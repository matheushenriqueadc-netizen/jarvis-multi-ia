import { getModel } from "./models";
import type { ChatAdapter, ChatReply, ChatRequest } from "./types";

/** Digite este comando no chat para ver o estado de erro. */
export const DEMO_ERROR_COMMAND = "/erro";

interface MockOptions {
  delayMs?: number;
}

/**
 * Adaptador de DEMONSTRAÇÃO. Não faz nenhuma chamada de rede e não consulta nenhuma IA:
 * devolve um texto fixo, sempre marcado como simulado.
 */
export function createMockChatAdapter(options: MockOptions = {}): ChatAdapter {
  const delayMs = options.delayMs ?? 900;

  return {
    id: "mock",
    isDemo: true,
    async send(request: ChatRequest): Promise<ChatReply> {
      await new Promise((resolve) => setTimeout(resolve, delayMs));

      const last = request.messages.at(-1);
      if (last?.content.trim().toLowerCase() === DEMO_ERROR_COMMAND) {
        throw new Error("Falha simulada: o provedor não respondeu (modo demonstração).");
      }

      const modelName = getModel(request.modelId)?.name ?? request.modelId;
      const excerpt = (last?.content ?? "").trim().slice(0, 140);

      return {
        demo: true,
        modelId: request.modelId,
        content:
          `Resposta simulada — nenhuma IA foi consultada.\n\n` +
          `Recebi sua mensagem: “${excerpt}”.\n` +
          `Modelo selecionado: ${modelName}.\n\n` +
          `Quando o OpenRouter for configurado no servidor, a resposta real do modelo aparecerá aqui.`,
      };
    },
  };
}
