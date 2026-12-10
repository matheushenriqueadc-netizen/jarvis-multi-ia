# JARVIS Multi-IA

Painel pessoal, em português do Brasil, para conversar com vários modelos de IA em um só lugar.
Aplicação web responsiva (mobile-first), instalável na tela inicial do Android.

> **Estado atual: modo demonstração.** A interface é real e navegável, mas nenhum provedor de IA
> está conectado. As respostas do chat são simuladas e sempre aparecem marcadas como tal.

## Contas e acesso (Supabase Auth)

- Cadastro, login e logout com e-mail e senha em `/auth` (única tela pública). O cadastro exige
  confirmação por e-mail.
- Painel, Chat, Histórico e Ajustes ficam em `src/routes/_authenticated/` e só abrem com sessão
  válida; sem sessão, o app leva ao login.
- Funções de servidor recebem o token da sessão (`src/lib/auth-attacher.ts`, registrado em
  `src/start.ts`) e o validam com `requireSupabaseAuth`. O portão de telas não substitui essa
  validação.
- O navegador usa apenas a chave publicável do Supabase. A `service_role` nunca vai ao navegador.
- **Ter conta não conecta nenhuma IA.** O chat continua em modo demonstração e as conversas
  continuam guardadas só neste dispositivo, sem vínculo com a conta.
- Ainda não existe "esqueci minha senha".
- No painel do Supabase, em Authentication → URL Configuration, o endereço do app precisa estar em
  Site URL / Redirect URLs para o link de confirmação voltar ao app.

## O que funciona de verdade

- Navegação entre **Painel**, **Chat**, **Histórico** e **Ajustes** (barra inferior no celular, lateral no computador).
- Chat: escrever e enviar mensagens, iniciar nova conversa, escolher provedor e modelo, estados de
  carregamento e de erro (envie `/erro` para ver o erro e o botão "Tentar novamente").
- Histórico: lista, busca por título e conteúdo (ignora acentos), abrir e apagar conversas.
- Preferências: nome, modelo padrão, enviar com Enter e redução de animações.
- Conversas e preferências guardadas **só neste dispositivo** (armazenamento local do navegador).
- Instalação na tela inicial (manifesto e ícones). Não há uso offline.
- Validação de formulários (mensagem e nome) e tratamento de erros.

## O que é demonstração (mock)

| Item | Situação |
| --- | --- |
| Respostas do chat | Texto fixo gerado por `src/services/mock-chat-adapter.ts`. Nenhuma IA é consultada. |
| Lista de modelos | Catálogo de exemplo em `src/services/models.ts`. Não foi consultado em nenhum provedor. |
| OpenRouter, Zapier, Glama | **Não configurados.** Existem apenas os contratos em `src/services/`. Nenhuma chamada de rede é feita. |
| Campos de chave nos Ajustes | Desativados de propósito: o navegador não coleta, guarda nem envia chaves. Mostram apenas onde a configuração ficará. |
| Uso e custos | Contagem local de mensagens. Custo real indisponível (nenhuma chamada paga existe). |

## Estrutura

```text
src/services/         contratos e adaptadores (sem segredos, sem chamadas reais)
  types.ts            ChatAdapter e os status de integração
  chat-service.ts     ponto único de troca do adaptador de chat (hoje: mock)
  mock-chat-adapter.ts  adaptador de demonstração
  openrouter.ts       futuro adaptador real (hoje recusa: "não configurado")
  zapier.ts, glama.ts futuras integrações
  validation.ts       regras de validação (zod)
src/store/            estado local: conversas e preferências
src/components/jarvis/  componentes reutilizáveis da interface
src/routes/           /auth (pública) e _authenticated/ (as quatro telas privadas)
src/test/             testes automáticos
```

## Variáveis de ambiente

Veja `.env.example`. Nenhuma é lida nesta versão. Todas são **somente de servidor**:

| Variável | Para quê |
| --- | --- |
| `OPENROUTER_API_KEY` | Respostas dos modelos de IA |
| `ZAPIER_WEBHOOK_URL` | Disparo de automações |
| `GLAMA_API_KEY` | Consulta de modelos |

Regras: nunca usar o prefixo `VITE_` (ele envia o valor ao navegador), nunca colocar valores no
código nem em arquivos versionados. No Lovable, os valores ficam em **Configurações do projeto → Segredos**.

## Próximos passos para conectar com segurança

1. Cadastrar `OPENROUTER_API_KEY` nos segredos do projeto.
2. Criar a função de servidor `src/lib/openrouter.functions.ts` (`createServerFn`), que lê a chave
   com `process.env` dentro do handler e chama o OpenRouter. Neste projeto (TanStack Start) as
   funções de servidor fazem o papel das Edge Functions do Supabase: o segredo fica no servidor do
   mesmo jeito e o navegador nunca o vê.
3. Fazer `openRouterChatAdapter` chamar essa função e trocá-lo em `getChatAdapter()`
   (`src/services/chat-service.ts`). Só então mudar o status para "Conectado".
4. Repetir o padrão para Glama (lista de modelos) e Zapier (automações).
5. Opcional: ativar o Lovable Cloud para contas de usuário e histórico sincronizado entre
   dispositivos. Antes de abrir o app a outras pessoas, exigir login nas funções de servidor,
   para ninguém gastar os créditos da sua chave.
6. GitHub: no editor do Lovable, conectar o projeto ao GitHub para sincronizar o código.

## Desenvolvimento

```sh
bun install
bun run dev      # servidor local
bun run test     # testes automáticos
```
