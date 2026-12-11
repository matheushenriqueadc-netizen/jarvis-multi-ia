interface GlamaServerRecord {
  id: string;
  name: string;
  namespace: string;
  slug: string;
  description?: string | null;
  url: string;
  repository?: { url?: string } | null;
  tools?: Array<{ name?: string }>;
  spdxLicense?: { name?: string; url?: string } | null;
  qualityScore?: number | null;
  isBoosted?: boolean;
}

export interface GlamaServerSearchResult {
  id: string;
  name: string;
  namespace: string;
  slug: string;
  description: string;
  url: string;
  repositoryUrl?: string;
  toolNames: string[];
  license?: string;
  licenseUrl?: string;
  qualityScore: number | null;
  isBoosted: boolean;
}

interface GlamaSearchInput {
  apiKey: string;
  query: string;
  first?: number;
  fetcher?: typeof fetch;
}

const GLAMA_SERVERS_ENDPOINT = "https://glama.ai/api/mcp/v1/servers";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTrustedHttpsUrl(value: unknown, hostname: string): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === hostname &&
      url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

function parseServer(value: unknown): GlamaServerSearchResult | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.namespace !== "string" ||
    typeof value.slug !== "string" ||
    !isTrustedHttpsUrl(value.url, "glama.ai")
  ) return null;

  const repository = isRecord(value.repository) && isTrustedHttpsUrl(value.repository.url, "github.com")
    ? value.repository.url
    : undefined;
  const license = isRecord(value.spdxLicense) ? value.spdxLicense : undefined;
  const tools = Array.isArray(value.tools) ? value.tools : [];

  return {
    id: value.id,
    name: value.name,
    namespace: value.namespace,
    slug: value.slug,
    description: typeof value.description === "string" ? value.description : "",
    url: value.url,
    ...(repository ? { repositoryUrl: repository } : {}),
    toolNames: tools.flatMap((tool) =>
      isRecord(tool) && typeof tool.name === "string" ? [tool.name] : [],
    ),
    ...(license && typeof license.name === "string" ? { license: license.name } : {}),
    ...(license && typeof license.url === "string" ? { licenseUrl: license.url } : {}),
    qualityScore: typeof value.qualityScore === "number" ? value.qualityScore : null,
    isBoosted: value.isBoosted === true,
  };
}

/** Searches Glama's MCP directory without exposing the API key to the browser. */
export async function searchGlamaServers({
  apiKey,
  query,
  first = 10,
  fetcher = fetch,
}: GlamaSearchInput): Promise<{ servers: GlamaServerSearchResult[]; hasNextPage: boolean; endCursor: string | null }> {
  if (!apiKey.trim()) throw new Error("Glama não está configurado no servidor.");
  const normalizedQuery = query.trim();
  if (!normalizedQuery) throw new Error("Informe um termo de pesquisa para consultar o diretório Glama.");
  if (normalizedQuery.length > 120) throw new Error("A pesquisa deve ter no máximo 120 caracteres.");
  if (!Number.isInteger(first) || first < 1 || first > 20) {
    throw new Error("A quantidade de resultados solicitada é inválida.");
  }

  const url = new URL(GLAMA_SERVERS_ENDPOINT);
  url.searchParams.set("first", String(first));
  url.searchParams.set("query", normalizedQuery);
  url.searchParams.set("sort", "search-relevance:desc");

  let response: Response;
  try {
    response = await fetcher(url.toString(), {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(12_000),
      redirect: "error",
    });
  } catch {
    throw new Error("Não foi possível alcançar o diretório Glama.");
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Glama recusou a autenticação. Verifique GLAMA_API_KEY no servidor.");
    }
    if (response.status === 429) {
      throw new Error("O limite de consultas do Glama foi atingido. Aguarde e tente novamente.");
    }
    throw new Error("O diretório Glama não conseguiu concluir a pesquisa.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("O diretório Glama retornou uma resposta inválida.");
  }

  if (!isRecord(payload) || !Array.isArray(payload.servers)) {
    throw new Error("O diretório Glama retornou uma resposta inválida.");
  }

  const pageInfo = isRecord(payload.pageInfo) ? payload.pageInfo : {};
  return {
    servers: payload.servers.flatMap((server) => {
      const parsed = parseServer(server);
      return parsed ? [parsed] : [];
    }),
    hasNextPage: pageInfo.hasNextPage === true,
    endCursor: typeof pageInfo.endCursor === "string" ? pageInfo.endCursor : null,
  };
}
