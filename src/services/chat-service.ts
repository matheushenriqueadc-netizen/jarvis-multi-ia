import { createMockChatAdapter } from "./mock-chat-adapter";
import type { ChatAdapter } from "./types";

const mockAdapter = createMockChatAdapter();

/**
 * Ponto único de troca do adaptador de chat.
 * Enquanto o OpenRouter não estiver configurado e validado no servidor, devolve o mock.
 */
export function getChatAdapter(): ChatAdapter {
  return mockAdapter;
}
