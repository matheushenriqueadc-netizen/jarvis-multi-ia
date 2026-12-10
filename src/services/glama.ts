import { DEMO_MODELS, type ModelInfo } from "./models";
import type { IntegrationStatus } from "./types";

/**
 * Glama (consulta de modelos) — AINDA NÃO INTEGRADO.
 * Hoje devolve o catálogo de demonstração. A consulta real deve acontecer em uma função de
 * servidor usando GLAMA_API_KEY e devolver ao navegador apenas a lista de modelos.
 */
export const GLAMA_STATUS: IntegrationStatus = "not_configured";

export interface ModelCatalog {
  source: "demo" | "glama";
  models: ModelInfo[];
}

export function listModels(): Promise<ModelCatalog> {
  return Promise.resolve({ source: "demo", models: [...DEMO_MODELS] });
}
