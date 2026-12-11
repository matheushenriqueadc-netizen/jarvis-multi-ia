# JARVIS Multi-IA

Painel pessoal, em português do Brasil, para conversar com vários modelos de IA em um só lugar.
Aplicação web responsiva (mobile-first), instalável na tela inicial do Android.

> **Estado desta branch:** o chat já está conectado ao OpenRouter por uma função de servidor autenticada.
> Para receber respostas reais, configure `OPENROUTER_API_KEY` no ambiente de servidor. Nenhuma chave
> é necessária ou aceita no navegador.

## Contas e acesso (Supabase Auth)

- Cadastro, login e logout com e-mail e senha em `/auth` (única tela pública). O cadastro exige confirmação por e-mail.
- Painel, Chat, Histórico e Ajustes ficam em `src/routes/_authenticated/` e só abrem com sessão válida.
- A função do OpenRouter exige `requireSupabaseAuth`; sem token válido a chamada é recusada no servidor.
- O navegador usa apenas a chave publicável do Supabase. A `service_role` nunca vai ao navegador.
- Conversas e preferências continuam guardadas só neste dispositivo (localStorage); ainda não há sincronização entre dispositivos.
- Ainda não existe "esqueci minha senha".
- No Supabase, em Authentication → URL Configuration, o endereço do app precisa estar em Site URL / Redirect URLs.

## Integração OpenRouter

- O navegador chama `src/lib/openrouter.functions.ts`; a chave é lida exclusivamente por `process.env.OPENROUTER_API_KEY` no handler.
- O cliente HTTP fica em `src/services/openrouter-core.ts`, com timeout, validação da resposta e mensagens de erro sem expor o corpo privado do provedor.
- O adaptador real é selecionado em `src/services/chat-service.ts`.
- A entrada é validada: modelo conhecido, mensagens com limite individual, até 30 turnos e 20.000 caracteres no total.
- A chamada tem limite de saída de 2.048 tokens para reduzir consumo.
- O modelo NVIDIA Nemotron 3 Ultra está no catálogo com o ID `nvidia/nemotron-3-ultra-550b-a55b:free`. A disponibilidade e os limites da variante gratuita dependem do OpenRouter e podem mudar.
- A integração só funcionará depois de adicionar o segredo e publicar esta branch no ambiente que hospeda as funções de servidor.

## Integração Zapier\n\n- A função `src/lib/zapier.functions.ts` exige sessão Supabase válida antes de disparar eventos.\n- O webhook fica em `ZAPIER_WEBHOOK_URL`, exclusivamente no servidor.\n- O cliente valida HTTPS, host oficial `hooks.zapier.com`, caminho de Catch Hook, bloqueia redirects, aplica timeout e não revela respostas privadas do provedor.\n- Eventos disponíveis: `jarvis.test` e `conversation.completed`. O envio é explícito; conversas não são compartilhadas automaticamente.\n- Em Ajustes → Zapier, siga as instruções para criar um Zap com Webhooks by Zapier → Catch Hook, configurar a URL como segredo do servidor e usar o botão de teste.\n\n## O que ainda não está integrado

| Componente | Estado |
| --- | --- |
| OpenRouter | Código integrado; aguarda `OPENROUTER_API_KEY` e deploy para teste real |
| Nemotron 3 Ultra | Opção no catálogo; depende da disponibilidade do modelo no OpenRouter |
| Glama | Não conectado; o conector Glama disponível nesta sessão retornou endpoint indisponível |
| Zapier | Webhook server-side implementado; aguarda URL `ZAPIER_WEBHOOK_URL` e teste na hospedagem |
| Histórico na nuvem | Não implementado; permanece no dispositivo |

## Segurança

- Nunca coloque `OPENROUTER_API_KEY` em código, no chat, no GitHub ou em variável com prefixo `VITE_`.
- Cadastre o segredo no painel do provedor de hospedagem como variável de ambiente exclusivamente server-side.
- A função valida a sessão Supabase antes de usar a chave.
- Não foi adicionada chave real, não foi executado deploy e não houve migração ou alteração no banco remoto.

## Desenvolvimento

```sh
bun install
bun run dev
bun run test
bun run build
```

Os testes ficam em `src/test/`. O workflow de CI executa testes e build em Pull Requests e atualizações desta branch.
