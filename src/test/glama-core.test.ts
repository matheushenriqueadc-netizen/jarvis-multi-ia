import { describe, expect, it, vi } from "vitest";

import { searchGlamaServers } from "@/services/glama-core";

describe("searchGlamaServers", () => {
  it("queries Glama's directory with the server-side bearer key", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          pageInfo: { endCursor: null, hasNextPage: false },
          servers: [
            {
              id: "abc123def4",
              name: "Playwright MCP",
              namespace: "microsoft",
              slug: "playwright-mcp",
              description: "Browser automation tools",
              url: "https://glama.ai/mcp/servers/microsoft/playwright-mcp",
              repository: { url: "https://github.com/microsoft/playwright-mcp" },
              tools: [
                {
                  name: "browser_navigate",
                  description: "Navigate a page",
                  inputSchema: { type: "object" },
                },
              ],
              spdxLicense: {
                name: "MIT",
                url: "https://spdx.org/licenses/MIT.html",
              },
              qualityScore: 4.2,
              isBoosted: false,
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const result = await searchGlamaServers({
      apiKey: "glm-server-secret",
      query: "browser automation",
      fetcher,
    });

    expect(result.servers[0]).toMatchObject({
      id: "abc123def4",
      name: "Playwright MCP",
      url: "https://glama.ai/mcp/servers/microsoft/playwright-mcp",
      toolNames: ["browser_navigate"],
      qualityScore: 4.2,
    });
    expect(fetcher).toHaveBeenCalledWith(
      "https://glama.ai/api/mcp/v1/servers?first=10&query=browser+automation&sort=search-relevance%3Adesc",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer glm-server-secret" },
        redirect: "error",
      }),
    );
  });

  it("rejects empty queries and missing API keys before network access", async () => {
    const fetcher = vi.fn();

    await expect(searchGlamaServers({ apiKey: "", query: "browser", fetcher })).rejects.toThrow(
      "não está configurado",
    );
    await expect(searchGlamaServers({ apiKey: "glm-secret", query: "  ", fetcher })).rejects.toThrow(
      "pesquisa",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sanitizes unauthorized and malformed directory responses", async () => {
    const unauthorized = vi
      .fn()
      .mockResolvedValue(new Response("private detail", { status: 401 }));
    await expect(
      searchGlamaServers({ apiKey: "glm-secret", query: "mcp", fetcher: unauthorized }),
    ).rejects.toThrow("Glama recusou a autenticação");

    const malformed = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ servers: "invalid" }), { status: 200 }));
    await expect(
      searchGlamaServers({ apiKey: "glm-secret", query: "mcp", fetcher: malformed }),
    ).rejects.toThrow("resposta inválida");
  });

  it("drops unsafe listing URLs and omits untrusted repository URLs", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          servers: [
            {
              id: "bad1234567",
              name: "Unsafe listing",
              namespace: "example",
              slug: "unsafe",
              url: "javascript:alert(1)",
              tools: [],
            },
            {
              id: "safe1234567",
              name: "Safe listing",
              namespace: "example",
              slug: "safe",
              url: "https://glama.ai/mcp/servers/example/safe",
              repository: { url: "https://evil.example/repo" },
              tools: [],
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const result = await searchGlamaServers({
      apiKey: "glm-secret",
      query: "safe",
      fetcher,
    });

    expect(result.servers).toHaveLength(1);
    expect(result.servers[0]?.url).toBe("https://glama.ai/mcp/servers/example/safe");
    expect(result.servers[0]?.repositoryUrl).toBeUndefined();
  });
});
