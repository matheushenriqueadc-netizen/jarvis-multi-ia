# JARVIS Multi-IA

Painel pessoal em português do Brasil para conversar com modelos de IA em uma interface responsiva, mobile-first e instalável na tela inicial do Android.

> **Estado desta branch:** o adaptador de chat usa OpenRouter por meio de uma função de servidor autenticada. A execução real depende de configurar `OPENROUTER_API_KEY` no ambiente de hospedagem e publicar a branch.

## Contas e acesso (Supabase Auth)

- Cadastro, login e logout com e-mail e senha em `/auth`; o cadastro exige confirmação por e-mail.
- Painel, Chat, Histórico e Ajustes ficam em `src/routes/_authenticated/` e exigem sessão válida.
- As funções de servidor usam `requireSupabaseAuth`, que valida o token no Supabase.
- O navegador usa apenas a chave publicável do Supabase; a `service_role` não deve ser enviada ao navegador.
- Conversas e preferências ficam no `localStorage` deste dispositivo. Sincronização entre dispositivos ainda não foi implementada.
- Recuperação de senha ainda não está implementada.
- Configure Site URL e Redirect URLs em Supabase → Authentication → URL Configuration.

## OpenRouter

- O navegador chama `src/lib/openrouter.functions.ts`; a chave é lida apenas no servidor por `process.env.OPENROUTER_API_KEY`.
- O cliente HTTP está em `src/services/openrouter-core.ts`, com timeout, validação da resposta e erros sanitizados.
- A entrada exige um modelo do catálogo, mensagens de usuário/assistente, até 30 mensagens e até 20.000 caracteres no total.
- A saída está limitada a 2.048 tokens.
- Nemotron 3 Ultra está listado como `nvidia/nemotron-3-ultra-550b-a55b:free`; disponibilidade e limites gratuitos dependem do OpenRouter e podem mudar.
- O catálogo atual é estático/de demonstração; não é uma listagem dinâmica do catálogo OpenRouter.
- Novas conversas usam `openrouter/free`, o roteador gratuito automático do OpenRouter. Ele escolhe um modelo gratuito disponível, sujeito a limites de uso e disponibilidade.
- O seletor oferece variantes gratuitas (`:free`) verificadas no catálogo atual; modelos pagos antigos deixam de aparecer como opções. Conversas antigas que usavam um modelo pago passam a usar o roteador gratuito, preservando as mensagens já salvas.
- O modelo automático do FreeLLMAPI é separado e pode gerar custos se a cadeia configurada incluir provedores pagos.

## Glama MCP directory

- Em Ajustes → Glama, o usuário autenticado pode pesquisar servidores MCP no diretório oficial do Glama.
- A função de servidor usa `GLAMA_API_KEY` apenas no backend; a chave nunca é enviada ao navegador.
- Os resultados exibem nome, descrição, ferramentas, licença, qualidade do schema e links oficiais do Glama e do repositório.
- A API do diretório exige atribuição visível ao Glama e link para cada listagem; a interface inclui esses créditos.
- Resultados de descoberta não instalam nem executam servidores. Ainda não existe runtime MCP no JARVIS.
- Configure `GLAMA_API_KEY` como segredo server-side. Sem a chave, a interface informa que a integração aguarda configuração.

## Zapier

- `src/lib/zapier.functions.ts` exige sessão Supabase válida antes de enviar eventos.
- O webhook fica em `ZAPIER_WEBHOOK_URL`, exclusivamente no servidor.
- A validação exige HTTPS, host oficial `hooks.zapier.com`, porta padrão, sem credenciais embutidas e caminho de Catch Hook.
- Redirecionamentos são bloqueados; há timeout e mensagens de erro sem conteúdo privado do provedor.
- Eventos permitidos: `jarvis.test` e `conversation.completed`. O envio é explícito; conversas não são transmitidas automaticamente.
- Em Ajustes → Zapier, crie um gatilho Webhooks by Zapier → Catch Hook, adicione uma ação no Zap, publique-o e configure a URL como segredo do servidor.

## Estado das integrações

| Componente | Estado |
| --- | --- |
| OpenRouter | Código integrado; aguarda `OPENROUTER_API_KEY` e deploy para teste real |
| Nemotron 3 Ultra | Presente no catálogo; disponibilidade depende do OpenRouter |
| Zapier | Código integrado; aguarda `ZAPIER_WEBHOOK_URL` e teste real |
| Glama | Busca no diretório MCP integrada; aguarda `GLAMA_API_KEY` e deploy |
| Histórico na nuvem | Não implementado; dados permanecem no dispositivo |
| MCP | Descoberta de servidores Glama disponível; execução de ferramentas MCP ainda não implementada |

## Segurança e publicação

- Nunca coloque `OPENROUTER_API_KEY`, `FREELLMAPI_API_KEY`, `ZAPIER_WEBHOOK_URL`, `GLAMA_API_KEY` ou tokens em código, no chat, no GitHub ou em variáveis com prefixo `VITE_`.
- Cadastre segredos no ambiente de hospedagem como variáveis server-side.
- Não houve inclusão de chaves reais, deploy, publicação, migração ou alteração no banco remoto nesta branch.
- O PR deve ser revisado e aprovado antes de qualquer merge em `main`.

## Desenvolvimento

```sh
bun install
bun run dev
bun run test
bun run build
```

O workflow de CI executa testes e build em Pull Requests e em atualizações de `main` e da branch de desenvolvimento.


## FreeLLMAPI (opcional)

O JARVIS pode usar uma instância **FreeLLMAPI hospedada separadamente** como provedor de roteamento automático. No seletor do chat, escolha **FreeLLMAPI → Automático**. O servidor encaminha a solicitação autenticada para `/v1/chat/completions` usando o modelo `auto`.

Configure no ambiente exclusivamente server-side:

- `FREELLMAPI_BASE_URL`: URL HTTPS pública da instância (por exemplo, `https://llm.seudominio.com`, sem o sufixo `/v1`).
- `FREELLMAPI_API_KEY`: chave unificada gerada na página Keys do FreeLLMAPI.

Apenas HTTP em `localhost`/loopback é aceito para desenvolvimento local. Não use `VITE_*` para essas variáveis e nunca envie a chave ao navegador ou ao repositório. A instância FreeLLMAPI deve ficar atrás de HTTPS e autenticação; não exponha seu painel administrativo diretamente à internet.

**Importante:** o FreeLLMAPI documenta sua instalação como single-user. O token configurado é compartilhado pelas solicitações do JARVIS. Antes de disponibilizar cadastro público ou vários usuários, implemente limites de uso por conta e isolamento de quotas. A integração não instala nem hospeda o FreeLLMAPI automaticamente.
