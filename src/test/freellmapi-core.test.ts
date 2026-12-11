import { describe, expect, it, vi } from "vitest";

import { requestFreeLLMAPICompletion } from "@/services/freellmapi-core";

describe("requestFreeLLMAPICompletion", () => {
  const input = {
    baseUrl: "https://llm.example.com/",
    apiKey: "freellmapi-test-token",
    modelId: "auto",
    messages: [{ role: "user" as const, content: "Olá" }],
  };

  it("calls the OpenAI-compatible endpoint and returns assistant content", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        model: "auto",
        choices: [{ message: { role: "assistant", content: "Resposta roteada" } }],
      }), { status: 200 }),
    );

    const result = await requestFreeLLMAPICompletion({
      baseUrl: "https://llm.example.com/",
      apiKey: "freellmapi-test-token",
      modelId: "auto",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    });

    expect(result).toEqual({ content: "Resposta roteada", modelId: "auto" });
    expect(fetcher).toHaveBeenCalledWith(
      "https://llm.example.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer freellmapi-test-token",
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  it("rejects non-HTTPS remote endpoints and URLs containing credentials", async () => {
    const fetcher = vi.fn();

    await expect(requestFreeLLMAPICompletion({
      ...input,
      baseUrl: "http://llm.example.com",
      fetcher,
    })).rejects.toThrow("HTTPS");

    await expect(requestFreeLLMAPICompletion({
      ...input,
      baseUrl: "https://user:pass@llm.example.com",
      fetcher,
    })).rejects.toThrow("URL");

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("allows HTTP only for loopback development endpoints", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        choices: [{ message: { content: "Local" } }],
      }), { status: 200 }),
    );

    await requestFreeLLMAPICompletion({
      ...input,
      baseUrl: "http://127.0.0.1:3001",
      fetcher,
    });

    expect(fetcher).toHaveBeenCalledWith(
      "http://127.0.0.1:3001/v1/chat/completions",
      expect.any(Object),
    );
  });

  it("sanitizes authentication, provider, and malformed response errors", async () => {
    const unauthorized = vi.fn().mockResolvedValue(new Response("secret detail", { status: 401 }));
    await expect(requestFreeLLMAPICompletion({ ...input, fetcher: unauthorized }))
      .rejects.toThrow("FreeLLMAPI recusou a autenticação");

    const unavailable = vi.fn().mockResolvedValue(new Response("private body", { status: 503 }));
    await expect(requestFreeLLMAPICompletion({ ...input, fetcher: unavailable }))
      .rejects.toThrow("temporariamente indisponível");

    const malformed = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [] }), { status: 200 }));
    await expect(requestFreeLLMAPICompletion({ ...input, fetcher: malformed }))
      .rejects.toThrow("resposta válida");
  });
});

it("reports the concrete model selected by FreeLLMAPI auto routing", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: "google/gemini-2.5-flash",
          choices: [{ message: { content: "Resposta roteada" } }],
        }),
        { status: 200 },
      ),
    );

    const result = await requestFreeLLMAPICompletion({
      baseUrl: "https://llm.example.com/",
      apiKey: "freellmapi-test-token",
      modelId: "auto",
      messages: [{ role: "user", content: "Olá" }],
      fetcher,
    });

    expect(result).toEqual({
      content: "Resposta roteada",
      modelId: "google/gemini-2.5-flash",
    });
  });
