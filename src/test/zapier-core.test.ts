import { describe, expect, it, vi } from "vitest";

import { postZapierWebhook } from "@/services/zapier-core";

describe("postZapierWebhook", () => {
  it("posts a structured event to the server-configured webhook", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));

    await expect(postZapierWebhook({
      webhookUrl: "https://hooks.zapier.com/hooks/catch/123/abc",
      event: "jarvis.test",
      payload: { source: "jarvis-multi-ia" },
      fetcher,
    })).resolves.toEqual({ delivered: true });

    expect(fetcher).toHaveBeenCalledWith(
      "https://hooks.zapier.com/hooks/catch/123/abc",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
        body: JSON.stringify({ event: "jarvis.test", payload: { source: "jarvis-multi-ia" } }),
      }),
    );
  });

  it("rejects non-HTTPS webhook destinations", async () => {
    const fetcher = vi.fn();
    await expect(postZapierWebhook({
      webhookUrl: "http://example.com/hook",
      event: "jarvis.test",
      payload: {},
      fetcher,
    })).rejects.toThrow("HTTPS");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects non-standard ports and embedded credentials", async () => {
    const fetcher = vi.fn();
    for (const webhookUrl of [
      "https://hooks.zapier.com:8443/hooks/catch/123/abc",
      "https://user:password@hooks.zapier.com/hooks/catch/123/abc",
    ]) {
      await expect(postZapierWebhook({
        webhookUrl,
        event: "jarvis.test",
        payload: {},
        fetcher,
      })).rejects.toThrow("oficial");
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires a Catch Hook path rather than a similarly prefixed path", async () => {
    const fetcher = vi.fn();
    await expect(postZapierWebhook({
      webhookUrl: "https://hooks.zapier.com/hooks/catch/123/abc/extra",
      event: "jarvis.test",
      payload: {},
      fetcher,
    })).rejects.toThrow("oficial");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not reveal webhook response bodies on failure", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("secret provider details", { status: 500 }));
    await expect(postZapierWebhook({
      webhookUrl: "https://hooks.zapier.com/hooks/catch/123/abc",
      event: "jarvis.test",
      payload: {},
      fetcher,
    })).rejects.toThrow("Zapier não aceitou");
  });
});
