import { sendOpenRouterMessage } from "@/lib/openrouter.functions";

import type { ChatAdapter, ChatReply, ChatRequest, IntegrationStatus } from "./types";

/** O segredo permanece no servidor; o navegador chama apenas a server function autenticada. */
export const OPENROUTER_STATUS: IntegrationStatus = "awaiting_setup";

export const openRouterChatAdapter: ChatAdapter = {
  id: "openrouter",
  isDemo: false,
  async send(request: ChatRequest): Promise<ChatReply> {
    return sendOpenRouterMessage({ data: request });
  },
};
