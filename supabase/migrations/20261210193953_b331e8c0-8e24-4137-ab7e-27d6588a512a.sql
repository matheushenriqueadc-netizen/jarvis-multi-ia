-- ============ Funções de apoio ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============ 1. profiles ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 40),
  default_model_id text,
  enter_to_send boolean NOT NULL DEFAULT true,
  reduce_motion boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id);
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria o perfil automaticamente quando uma conta é criada
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ 2. conversations ============
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Nova conversa' CHECK (char_length(title) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)  -- permite amarrar cada mensagem ao dono da conversa
);

CREATE INDEX conversations_user_updated_idx
  ON public.conversations (user_id, updated_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversations_select_own" ON public.conversations
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "conversations_insert_own" ON public.conversations
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "conversations_update_own" ON public.conversations
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "conversations_delete_own" ON public.conversations
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE TRIGGER conversations_set_updated_at BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ 3. messages ============
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL CHECK (char_length(content) <= 100000),
  provider text,
  model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- a mensagem só pode apontar para uma conversa do mesmo usuário
  CONSTRAINT messages_conversation_owner_fkey
    FOREIGN KEY (conversation_id, user_id)
    REFERENCES public.conversations (id, user_id) ON DELETE CASCADE
);

COMMENT ON TABLE public.messages IS
  'Mensagens das conversas. Usuários autenticados só inserem role = ''user''. Mensagens ''assistant'' e ''system'' são gravadas exclusivamente pelo backend com service_role. Sem UPDATE para usuários.';

CREATE INDEX messages_conversation_created_idx
  ON public.messages (conversation_id, created_at);
CREATE INDEX messages_user_id_idx ON public.messages (user_id);

-- Sem UPDATE: o histórico não é editável pelo usuário
GRANT SELECT, INSERT, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "messages_select_own" ON public.messages
  FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
    )
  );

-- AJUSTE 1: o usuário só cria mensagens com role = 'user'
CREATE POLICY "messages_insert_own_user_role" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    role = 'user'
    AND (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "messages_delete_own" ON public.messages
  FOR DELETE TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
    )
  );

-- ============ 4. provider_settings ============
CREATE TABLE public.provider_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (char_length(provider) BETWEEN 1 AND 50),
  enabled boolean NOT NULL DEFAULT true,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider),
  CONSTRAINT provider_settings_is_object CHECK (jsonb_typeof(settings) = 'object'),
  CONSTRAINT provider_settings_size CHECK (octet_length(settings::text) <= 8192),
  CONSTRAINT provider_settings_no_secrets CHECK (
    settings::text !~* '"[^"]*(api[_-]?key|secret|password|passwd|authorization|bearer|webhook)[^"]*":'
    AND settings::text !~ 'sk-[A-Za-z0-9_-]{16,}'
  )
);

-- AJUSTE 2: documentação no próprio banco
COMMENT ON TABLE public.provider_settings IS
  'Somente configurações NÃO SECRETAS por provedor (ex.: modelo preferido, temperatura, ativado/desativado). PROIBIDO guardar chaves de API, tokens, senhas ou endereços de webhook: esses valores ficam exclusivamente nos secrets do backend e nunca passam pelo navegador nem por esta tabela.';
COMMENT ON COLUMN public.provider_settings.settings IS
  'Objeto JSON com preferências não secretas. Nunca colocar chaves de API, tokens, senhas ou webhooks aqui; use os secrets do backend.';
COMMENT ON CONSTRAINT provider_settings_no_secrets ON public.provider_settings IS
  'Barreira extra, NÃO uma garantia: recusa apenas nomes de campo e formatos de chave conhecidos. Um segredo com outro nome ou formato passaria. A proteção real é a regra de nunca enviar segredos para esta tabela.';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.provider_settings TO authenticated;
GRANT ALL ON public.provider_settings TO service_role;
ALTER TABLE public.provider_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "provider_settings_select_own" ON public.provider_settings
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "provider_settings_insert_own" ON public.provider_settings
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "provider_settings_update_own" ON public.provider_settings
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "provider_settings_delete_own" ON public.provider_settings
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE TRIGGER provider_settings_set_updated_at BEFORE UPDATE ON public.provider_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ 5. usage_logs ============
CREATE TABLE public.usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider text NOT NULL,
  model text NOT NULL,
  input_tokens integer NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens integer NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  cost_usd numeric(12, 6) CHECK (cost_usd IS NULL OR cost_usd >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.usage_logs IS
  'Registros de uso gravados somente pelo backend com service_role. Usuários apenas leem os próprios registros.';

CREATE INDEX usage_logs_user_created_idx
  ON public.usage_logs (user_id, created_at DESC);

GRANT SELECT ON public.usage_logs TO authenticated;
GRANT ALL ON public.usage_logs TO service_role;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "usage_logs_select_own" ON public.usage_logs
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);