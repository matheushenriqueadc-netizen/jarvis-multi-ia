export interface ProviderInfo {
  id: string;
  name: string;
}

export interface ModelInfo {
  /** Identificador no formato usado pelo provedor. */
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
 * Modelos atualmente selecionáveis no chat.
 * As variantes OpenRouter :free e openrouter/free têm preço de inferência zero,
 * mas continuam sujeitas a limites e disponibilidade dos provedores.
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
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "Nemotron 3 Ultra (gratuito)",
    vendor: "NVIDIA",
    providerId: "openrouter",
    description: "Raciocínio e ferramentas; variante gratuita sujeita à disponibilidade do OpenRouter",
  },
  {
    id: "meta/muse-ember-1.1:free",
    name: "Muse Ember 1.1 (gratuito)",
    vendor: "Meta",
    providerId: "openrouter",
    description: "Modelo leve para tarefas de execução e programação",
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    name: "Nemotron 3.5 Super VL (gratuito)",
    vendor: "NVIDIA",
    providerId: "openrouter",
    description: "Modelo multimodal com entrada de texto, imagem e vídeo",
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    name: "Nemotron 3.5 Lightning (gratuito)",
    vendor: "NVIDIA",
    providerId: "openrouter",
    description: "Modelo otimizado para tarefas rápidas e agentes",
  },
  {
    id: "recursive/flint-v1.1:free",
    name: "Flint 1.1 (gratuito)",
    vendor: "Recursive",
    providerId: "openrouter",
    description: "Modelo aberto com foco em programação e uso de ferramentas",
  },
  {
    id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    name: "Nemotron 3 Nano Omni (gratuito)",
    vendor: "NVIDIA",
    providerId: "openrouter",
    description: "Modelo multimodal de raciocínio",
  },
  {
    id: "liquid/lfm-3-1.7b:free",
    name: "LFM3 1.7B (gratuito)",
    vendor: "LiquidAI",
    providerId: "openrouter",
    description: "Modelo compacto para agentes e respostas estruturadas",
  },
  {
    id: "google/gemma-4-26b-a4b-it:free",
    name: "Gemma 4 26B A4B (gratuito)",
    vendor: "Google",
    providerId: "openrouter",
    description: "Modelo multimodal aberto",
  },
  {
    id: "google/gemma-4-31b-it:free",
    name: "Gemma 4 31B (gratuito)",
    vendor: "Google",
    providerId: "openrouter",
    description: "Modelo multimodal aberto",
  },
  {
    id: "auto",
    name: "Automático (FreeLLMAPI)",
    vendor: "FreeLLMAPI",
    providerId: "freellmapi",
    description: "Usa a cadeia de roteamento configurada na sua instância; provedores pagos podem gerar custos",
  },
];

/** Modelos antigos permanecem reconhecidos para exibir o histórico existente. */
const LEGACY_MODELS: readonly ModelInfo[] = [
  {
    id: "openai/gpt-4o-mini",
    name: "GPT-4o mini",
    vendor: "OpenAI",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Claude 3.5 Sonnet",
    vendor: "Anthropic",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
  {
    id: "google/gemini-2.0-flash-001",
    name: "Gemini 2.0 Flash",
    vendor: "Google",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    name: "Llama 3.3 70B",
    vendor: "Meta",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
  {
    id: "mistralai/mistral-large",
    name: "Mistral Large",
    vendor: "Mistral",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
  {
    id: "deepseek/deepseek-chat",
    name: "DeepSeek Chat",
    vendor: "DeepSeek",
    providerId: "openrouter",
    description: "Modelo legado; pode gerar custos",
  },
];

export const DEFAULT_MODEL_ID = "openrouter/free";

export function isSelectableModel(id: string): boolean {
  return DEMO_MODELS.some((model) => model.id === id);
}

export function isKnownModel(id: string): boolean {
  return isSelectableModel(id) || LEGACY_MODELS.some((model) => model.id === id);
}

export function getModel(id: string): ModelInfo | undefined {
  return (
    DEMO_MODELS.find((model) => model.id === id) ??
    LEGACY_MODELS.find((model) => model.id === id)
  );
}

export function modelsForProvider(providerId: string): ModelInfo[] {
  return DEMO_MODELS.filter((model) => model.providerId === providerId);
}
