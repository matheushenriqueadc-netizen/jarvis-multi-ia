import type { IntegrationStatus } from "./types";
import { IntegrationNotConfiguredError } from "./types";

/**
 * Zapier — AINDA NÃO INTEGRADO.
 * O endereço do webhook é um segredo (ZAPIER_WEBHOOK_URL) e só pode ser usado por uma
 * função de servidor. Nenhuma automação é disparada nesta versão.
 */
export const ZAPIER_STATUS: IntegrationStatus = "not_configured";

export interface AutomationInfo {
  id: string;
  name: string;
}

export function listAutomations(): Promise<AutomationInfo[]> {
  return Promise.resolve([]);
}

export function triggerAutomation(_id: string, _payload: Record<string, unknown>): Promise<never> {
  return Promise.reject(new IntegrationNotConfiguredError("Zapier"));
}
