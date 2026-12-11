import { describe, expect, it, vi } from "vitest";

import { requestOpenRouterCompletion } from "@/services/openrouter-core";

describe("requestOpenRouterCompletion", () => {
  it("sends the selected model and returns the assistant text", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        choices: [{ message: { role: "assistant", content: "Olá do Nemotron" } }],
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );

    const result = await requestOpenRouterCompletion({
      apiKey: "server-secret",
      modelId: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    });

    expect(result.content).toBe("Olá do Nemotron");
    expect(result.modelId).toBe("nvidia/nemotron-3-ultra-550b-a55b:free");
    expect(fetcher).toHaveBeenCalledWith(
      "https://openrouter.ai/api/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer server-secret" }),
      }),
    );
  });

  it("rejects empty or malformed provider responses", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
    );

    await expect(requestOpenRouterCompletion({
      apiKey: "server-secret",
      modelId: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    })).rejects.toThrow("resposta válida");
  });

  it("does not leak provider error bodies or credentials", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "private provider detail" } }), { status: 401 }),
    );

    await expect(requestOpenRouterCompletion({
      apiKey: "server-secret",
      modelId: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    })).rejects.toThrow("OpenRouter recusou a autenticação");
  });
});

it("reports the concrete model selected by OpenRouter's free router", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: "meta-llama/llama-3.3-70b-instruct:free",
          choices: [{ message: { role: "assistant", content: "Resposta gratuita" } }],
        }),
        { status: 200 },
      ),
    );

    const result = await requestOpenRouterCompletion({
      apiKey: "server-secret",
      modelId: "openrouter/free",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    });

    expect(result).toEqual({
      content: "Resposta gratuita",
      modelId: "meta-llama/llama-3.3-70b-instruct:free",
    });
  });
