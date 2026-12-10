-- Remove os privilégios herdados do padrão do banco
REVOKE ALL ON public.profiles, public.conversations, public.messages,
              public.provider_settings, public.usage_logs
  FROM PUBLIC, anon, authenticated;

-- Reconcede a authenticated apenas o que foi aprovado
GRANT SELECT, INSERT, UPDATE          ON public.profiles          TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE  ON public.conversations     TO authenticated;
GRANT SELECT, INSERT, DELETE          ON public.messages          TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE  ON public.provider_settings TO authenticated;
GRANT SELECT                          ON public.usage_logs        TO authenticated;

-- Função de trigger não precisa ser executável por usuários
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Índice que cobre a chave estrangeira composta
CREATE INDEX messages_conversation_user_idx
  ON public.messages (conversation_id, user_id);

-- Tabelas futuras criadas pelo papel postgres não nascem abertas
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;