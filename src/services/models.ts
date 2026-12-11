export interface ProviderInfo {
  id: string;
  name: string;
}

export interface ModelInfo {
  /** Identificador no formato usado pelo OpenRouter: "fornecedor/modelo". */
  id: string;
  name: string;
  vendor: string;
  providerId: string;
  description: string;
}

export const PROVIDERS: readonly ProviderInfo[] = [
  { id: "openrouter", name: "OpenRouter" },
  { id: "freellmapi", name: "FreeLLMAPI" },
];

/**
 * Catálogo de DEMONSTRAÇÃO. Serve para exercitar o seletor de modelos.
 * Não foi consultado em nenhum provedor: a lista real virá do servidor (Glama/OpenRouter).
 */
export const DEMO_MODELS: readonly ModelInfo[] = [
  {
    id: "openrouter/free",
    name: "Automático (gratuito)",
    vendor: "OpenRouter",
    providerId: "openrouter",
    description: "Seleciona automaticamente um modelo gratuito disponível; sujeito a limites e disponibilidade",
  },
  {
    id: "openai/gpt-4o-mini",
    name: "GPT-4o mini",
    vendor: "OpenAI",
    providerId: "openrouter",
    description: "Uso geral, rápido",
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Claude 3.5 Sonnet",
    vendor: "Anthropic",
    providerId: "openrouter",
    description: "Texto longo e análise",
  },
  {
    id: "google/gemini-2.0-flash-001",
    name: "Gemini 2.0 Flash",
    vendor: "Google",
    providerId: "openrouter",
    description: "Respostas rápidas",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    name: "Llama 3.3 70B",
    vendor: "Meta",
    providerId: "openrouter",
    description: "Modelo aberto",
  },
  {
    id: "mistralai/mistral-large",
    name: "Mistral Large",
    vendor: "Mistral",
    providerId: "openrouter",
    description: "Multilíngue",
  },
  {
    id: "deepseek/deepseek-chat",
    name: "DeepSeek Chat",
    vendor: "DeepSeek",
    providerId: "openrouter",
    description: "Código e raciocínio",
  },
  {
    id: "auto",
    name: "Automático (roteamento inteligente)",
    vendor: "FreeLLMAPI",
    providerId: "freellmapi",
    description: "Escolhe automaticamente um modelo disponível e tenta alternativas em caso de falha",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "Nemotron 3 Ultra (gratuito)",
    vendor: "NVIDIA",
    providerId: "openrouter",
    description: "Raciocínio e ferramentas; variante gratuita sujeita à disponibilidade do OpenRouter",
  },
];

export const DEFAULT_MODEL_ID = "openrouter/free";

export function isKnownModel(id: string): boolean {
  return DEMO_MODELS.some((m) => m.id === id);
}

export function getModel(id: string): ModelInfo | undefined {
  return DEMO_MODELS.find((m) => m.id === id);
}

export function modelsForProvider(providerId: string): ModelInfo[] {
  return DEMO_MODELS.filter((m) => m.providerId === providerId);
}
