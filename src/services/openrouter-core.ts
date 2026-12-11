import type { ChatTurn } from "./types";

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

interface OpenRouterCompletionInput {
  apiKey: string;
  modelId: string;
  messages: ChatTurn[];
  fetcher?: typeof fetch;
}

interface OpenRouterCompletionResult {
  content: string;
  modelId: string;
}

export async function requestOpenRouterCompletion({
  apiKey,
  modelId,
  messages,
  fetcher = fetch,
}: OpenRouterCompletionInput): Promise<OpenRouterCompletionResult> {
  if (!apiKey.trim()) throw new Error("OpenRouter não está configurado no servidor.");

  let response: Response;
  try {
    response = await fetcher(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://jarvis-multi-ia.lovable.app",
        "X-Title": "JARVIS Multi-IA",
      },
      body: JSON.stringify({ model: modelId, messages, temperature: 0.7, max_tokens: 2048 }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new Error("Não foi possível alcançar o OpenRouter. Verifique a conexão e tente novamente.");
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("O OpenRouter recusou a autenticação. Verifique a chave configurada no servidor.");
    }
    if (response.status === 402) {
      throw new Error("O OpenRouter informou que não há créditos disponíveis para esta solicitação.");
    }
    if (response.status === 429) {
      throw new Error("Limite de solicitações do OpenRouter atingido. Aguarde e tente novamente.");
    }
    if (response.status >= 500) {
      throw new Error("O serviço do OpenRouter está temporariamente indisponível.");
    }
    throw new Error("O OpenRouter recusou a solicitação. Verifique o modelo selecionado.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("O OpenRouter retornou uma resposta inválida.");
  }

  if (!payload || typeof payload !== "object" || !("choices" in payload)) {
    throw new Error("O OpenRouter não retornou uma resposta válida.");
  }

  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error("O OpenRouter não retornou uma resposta válida para este modelo.");
  }

  const message = choices[0]?.message;
  const content = message && typeof message === "object" && "content" in message
    ? (message as { content?: unknown }).content
    : undefined;

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("O modelo retornou uma resposta vazia ou em formato não suportado.");
  }

  const selectedModelId = (payload as { model?: unknown }).model;
  return {
    content: content.trim(),
    modelId:
      typeof selectedModelId === "string" && selectedModelId.trim()
        ? selectedModelId
        : modelId,
  };
}
