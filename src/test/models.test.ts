import { describe, expect, it } from "vitest";

import { getModel, isKnownModel, modelsForProvider } from "@/services/models";

describe("Nemotron model catalog", () => {
  it("includes the free Nemotron 3 Ultra OpenRouter model", () => {
    const model = getModel("nvidia/nemotron-3-ultra-550b-a55b:free");

    expect(model).toMatchObject({
      id: "nvidia/nemotron-3-ultra-550b-a55b:free",
      name: "Nemotron 3 Ultra (gratuito)",
      vendor: "NVIDIA",
      providerId: "openrouter",
    });
    expect(isKnownModel("nvidia/nemotron-3-ultra-550b-a55b:free")).toBe(true);
  });

  it("exposes Nemotron through the OpenRouter provider model list", () => {
    expect(
      modelsForProvider("openrouter").some(
        (model) => model.id === "nvidia/nemotron-3-ultra-550b-a55b:free",
      ),
    ).toBe(true);
  });
});


describe("FreeLLMAPI model catalog", () => {
  it("exposes the automatic routing model under the FreeLLMAPI provider", () => {
    expect(getModel("auto")).toMatchObject({
      id: "auto",
      name: "Automático (roteamento inteligente)",
      vendor: "FreeLLMAPI",
      providerId: "freellmapi",
    });
    expect(isKnownModel("auto")).toBe(true);
    expect(modelsForProvider("freellmapi").map((model) => model.id)).toContain("auto");
  });
});
