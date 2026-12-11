import { describe, expect, it } from "vitest";

import { DEFAULT_MODEL_ID, getModel, isKnownModel, isSelectableModel, modelsForProvider } from "@/services/models";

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

describe("OpenRouter free routing", () => {
  it("uses OpenRouter's free-model router as the default model", () => {
    expect(DEFAULT_MODEL_ID).toBe("openrouter/free");
    expect(getModel("openrouter/free")).toMatchObject({
      id: "openrouter/free",
      name: "Automático (gratuito)",
      vendor: "OpenRouter",
      providerId: "openrouter",
    });
    expect(isKnownModel("openrouter/free")).toBe(true);
  });
});

describe("free-only selectable catalog", () => {
  it("keeps legacy paid models readable but prevents selecting them", () => {
    expect(getModel("openai/gpt-4o-mini")?.name).toBe("GPT-4o mini");
    expect(isKnownModel("openai/gpt-4o-mini")).toBe(true);
    expect(isSelectableModel("openai/gpt-4o-mini")).toBe(false);
    expect(modelsForProvider("openrouter").some((model) => model.id === "openai/gpt-4o-mini")).toBe(false);
  });

  it("allows the curated free models", () => {
    expect(isSelectableModel("openrouter/free")).toBe(true);
    expect(isSelectableModel("nvidia/nemotron-3-ultra-550b-a55b:free")).toBe(true);
  });
});
