import { openRouterChatAdapter } from "./openrouter";
import type { ChatAdapter } from "./types";

/** Todas as conversas usam OpenRouter; sem segredo no servidor, a função retorna erro explícito. */
export function getChatAdapter(): ChatAdapter {
  return openRouterChatAdapter;
}
