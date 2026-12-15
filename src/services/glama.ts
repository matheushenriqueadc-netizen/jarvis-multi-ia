import { DEMO_MODELS, type ModelInfo } from "./models";
import type { IntegrationStatus } from "./types";

/**
 * O catálogo local de modelos permanece em demonstração.
 * A pesquisa do diretório de servidores MCP Glama é implementada separadamente em glama-core
 * e glama.functions, usando GLAMA_API_KEY exclusivamente no servidor.
 */
export const GLAMA_STATUS: IntegrationStatus = "not_configured";

export interface ModelCatalog {
  source: "demo" | "glama";
  models: ModelInfo[];
}

export function listModels(): Promise<ModelCatalog> {
  return Promise.resolve({ source: "demo", models: [...DEMO_MODELS] });
}
