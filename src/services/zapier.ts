import { sendZapierEvent } from "@/lib/zapier.functions";

import type { IntegrationStatus } from "./types";

export const ZAPIER_STATUS: IntegrationStatus = "awaiting_setup";

export interface AutomationInfo {
  id: string;
  name: string;
}

export function listAutomations(): Promise<AutomationInfo[]> {
  return Promise.resolve([
    { id: "jarvis.test", name: "Teste de conexão" },
    { id: "conversation.completed", name: "Evento de conversa concluída" },
  ]);
}

/** Dispara um evento explicitamente solicitado; não envia conversas automaticamente. */
export async function triggerAutomation(
  id: string,
  payload: Record<string, unknown>,
): Promise<{ delivered: true; event: string }> {
  if (id !== "jarvis.test" && id !== "conversation.completed") {
    throw new Error("Evento de automação não reconhecido.");
  }
  return sendZapierEvent({ data: { event: id, payload } });
}
