import type { ChatTurn } from "./types";

interface FreeLLMAPICompletionInput {
  baseUrl: string;
  apiKey: string;
  modelId: string;
  messages: ChatTurn[];
  fetcher?: typeof fetch;
}

interface FreeLLMAPICompletionResult {
  content: string;
  modelId: string;
}

function resolveChatEndpoint(baseUrl: string): string {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error("A URL do FreeLLMAPI é inválida.");
  }

  const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  const localDevelopment = url.protocol === "http:" && loopbackHosts.has(url.hostname);
  if (url.protocol !== "https:" && !localDevelopment) {
    throw new Error("A URL remota do FreeLLMAPI deve usar HTTPS.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("A URL do FreeLLMAPI contém componentes não permitidos.");
  }

  const basePath = url.pathname.replace(/\/+$/, "");
  url.pathname = basePath.endsWith("/v1")
    ? `${basePath}/chat/completions`
    : `${basePath}/v1/chat/completions`;
  return url.toString();
}

export async function requestFreeLLMAPICompletion({
  baseUrl,
  apiKey,
  modelId,
  messages,
  fetcher = fetch,
}: FreeLLMAPICompletionInput): Promise<FreeLLMAPICompletionResult> {
  if (!apiKey.trim()) throw new Error("FreeLLMAPI não está configurado no servidor.");
  const endpoint = resolveChatEndpoint(baseUrl);

  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: modelId, messages, temperature: 0.7, max_tokens: 2048 }),
      signal: AbortSignal.timeout(45_000),
      redirect: "error",
    });
  } catch {
    throw new Error("Não foi possível alcançar o FreeLLMAPI. Verifique o endereço e tente novamente.");
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("FreeLLMAPI recusou a autenticação. Verifique a chave unificada no servidor.");
    }
    if (response.status === 429) {
      throw new Error("O limite de solicitações do FreeLLMAPI foi atingido. Aguarde e tente novamente.");
    }
    if (response.status >= 500) {
      throw new Error("O serviço FreeLLMAPI está temporariamente indisponível.");
    }
    throw new Error("FreeLLMAPI recusou a solicitação. Verifique a configuração do roteador.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("FreeLLMAPI retornou uma resposta inválida.");
  }

  if (!payload || typeof payload !== "object" || !("choices" in payload)) {
    throw new Error("FreeLLMAPI não retornou uma resposta válida.");
  }

  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error("FreeLLMAPI não retornou uma resposta válida para este modelo.");
  }

  const message = choices[0]?.message;
  const content = message && typeof message === "object" && "content" in message
    ? (message as { content?: unknown }).content
    : undefined;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("O modelo do FreeLLMAPI retornou uma resposta vazia ou em formato não suportado.");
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
