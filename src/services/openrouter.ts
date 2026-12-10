import type { ChatAdapter, ChatReply, ChatRequest, IntegrationStatus } from "./types";
import { IntegrationNotConfiguredError } from "./types";

/**
 * OpenRouter — AINDA NÃO INTEGRADO.
 *
 * Como conectar com segurança (próximo passo):
 * 1. Guardar OPENROUTER_API_KEY nos segredos do projeto (nunca com prefixo VITE_, nunca no código).
 * 2. Criar uma função de servidor (createServerFn em src/lib/openrouter.functions.ts) que lê a
 *    chave com process.env dentro do handler e chama a API do OpenRouter.
 * 3. Fazer este adaptador chamar essa função de servidor e trocar o adaptador em chat-service.ts.
 *
 * O navegador nunca deve ver a chave nem chamar o OpenRouter diretamente.
 */
export const OPENROUTER_STATUS: IntegrationStatus = "not_configured";

export const openRouterChatAdapter: ChatAdapter = {
  id: "openrouter",
  isDemo: false,
  send(_request: ChatRequest): Promise<ChatReply> {
    return Promise.reject(new IntegrationNotConfiguredError("OpenRouter"));
  },
};
