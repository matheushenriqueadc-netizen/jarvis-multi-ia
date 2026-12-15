import { GLAMA_STATUS } from "./glama";
import { FREELLMAPI_STATUS } from "./freellmapi";
import { OPENROUTER_STATUS } from "./openrouter";
import type { IntegrationStatus } from "./types";
import { ZAPIER_STATUS } from "./zapier";

export interface IntegrationInfo {
  id: "openrouter" | "freellmapi" | "zapier" | "glama";
  name: string;
  purpose: string;
  status: IntegrationStatus;
  /** Nome da variável de ambiente (somente servidor) que a integração vai usar. */
  envVar: string;
}

export const INTEGRATIONS: readonly IntegrationInfo[] = [
  {
    id: "openrouter",
    name: "OpenRouter",
    purpose: "Respostas dos modelos de IA",
    status: OPENROUTER_STATUS,
    envVar: "OPENROUTER_API_KEY",
  },
  {
    id: "freellmapi",
    name: "FreeLLMAPI",
    purpose: "Roteamento automático e fallback entre provedores",
    status: FREELLMAPI_STATUS,
    envVar: "FREELLMAPI_BASE_URL + FREELLMAPI_API_KEY",
  },
  {
    id: "zapier",
    name: "Zapier",
    purpose: "Automações",
    status: ZAPIER_STATUS,
    envVar: "ZAPIER_WEBHOOK_URL",
  },
  {
    id: "glama",
    name: "Glama",
    purpose: "Busca no diretório de servidores MCP",
    status: GLAMA_STATUS,
    envVar: "GLAMA_API_KEY",
  },
];

export function connectedCount(): number {
  return INTEGRATIONS.filter((i) => i.status === "connected").length;
}
