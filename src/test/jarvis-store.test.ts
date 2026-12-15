import { beforeEach, describe, expect, it } from "vitest";

import { createMockChatAdapter } from "@/services/mock-chat-adapter";
import { DEFAULT_MODEL_ID } from "@/services/models";
import { messageInputSchema } from "@/services/validation";
import { DEFAULT_PREFS, jarvis, searchConversations, type Conversation } from "@/store/jarvis-store";

const adapter = createMockChatAdapter({ delayMs: 0 });
const STORAGE_KEY = "jarvis-multi-ia.v1";

function stored(): { conversations: Conversation[] } {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{"conversations":[]}') as {
    conversations: Conversation[];
  };
}

describe("conversas em modo demonstração", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jarvis.resetForTests();
  });

  it("marca a resposta como simulada e guarda a conversa no dispositivo", async () => {
    const id = jarvis.createConversation(DEFAULT_MODEL_ID);
    await jarvis.sendMessage(id, "Qual a previsão do tempo?", adapter);

    const conversation = stored().conversations.find((c) => c.id === id);
    expect(conversation?.title).toBe("Qual a previsão do tempo?");
    expect(conversation?.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(conversation?.messages[1]?.demo).toBe(true);
    expect(conversation?.messages[1]?.content).toContain("nenhuma IA foi consultada");
  });

  it("não cria resposta quando o provedor falha e permite tentar de novo", async () => {
    const id = jarvis.createConversation(DEFAULT_MODEL_ID);
    await jarvis.sendMessage(id, "/erro", adapter);
    expect(stored().conversations[0]?.messages).toHaveLength(1);

    await jarvis.retry(id, createMockChatAdapter({ delayMs: 0 }));
    expect(stored().conversations[0]?.messages).toHaveLength(1);
  });

  it("usa o modelo escolhido na conversa", async () => {
    const id = jarvis.createConversation(DEFAULT_MODEL_ID);
    jarvis.setConversationModel(id, "meta/muse-ember-1.1:free");
    await jarvis.sendMessage(id, "Olá", adapter);
    expect(stored().conversations[0]?.messages[1]?.modelId).toBe("meta/muse-ember-1.1:free");
  });

  it("moves saved paid-model defaults and conversations to the free router", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        conversations: [
          {
            id: "legacy-conversation",
            title: "Old chat",
            modelId: "openai/gpt-4o-mini",
            createdAt: 1,
            updatedAt: 1,
            messages: [
              {
                id: "legacy-message",
                role: "assistant",
                content: "Old answer",
                createdAt: 1,
                demo: false,
                modelId: "openai/gpt-4o-mini",
              },
            ],
          },
        ],
        prefs: { ...DEFAULT_PREFS, defaultModelId: "openai/gpt-4o-mini" },
      }),
    );

    jarvis.createConversation(DEFAULT_MODEL_ID);

    const legacy = stored().conversations.find(
      (conversation) => conversation.id === "legacy-conversation",
    );
    expect(legacy?.modelId).toBe(DEFAULT_MODEL_ID);
    expect(legacy?.messages[0]?.modelId).toBe("openai/gpt-4o-mini");
  });

  it("nunca grava nada além de conversas e preferências", async () => {
    const id = jarvis.createConversation(DEFAULT_MODEL_ID);
    await jarvis.sendMessage(id, "Olá", adapter);
    expect(Object.keys(window.localStorage)).toEqual([STORAGE_KEY]);
    expect(Object.keys(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}")).sort()).toEqual(
      ["conversations", "prefs"],
    );
  });
});

describe("busca no histórico", () => {
  const base = { modelId: DEFAULT_MODEL_ID, createdAt: 1, updatedAt: 1 };
  const conversations: Conversation[] = [
    { ...base, id: "a", title: "Roteiro de viagem", messages: [] },
    {
      ...base,
      id: "b",
      title: "Código",
      messages: [
        { id: "m", role: "user", content: "Função em Python", createdAt: 1, demo: false, modelId: "x" },
      ],
    },
  ];

  it("encontra por título e por conteúdo, ignorando acentos e maiúsculas", () => {
    expect(searchConversations(conversations, "VIAGEM").map((c) => c.id)).toEqual(["a"]);
    expect(searchConversations(conversations, "funcao").map((c) => c.id)).toEqual(["b"]);
    expect(searchConversations(conversations, "inexistente")).toEqual([]);
    expect(searchConversations(conversations, "  ")).toHaveLength(2);
  });
});

describe("validação de formulários", () => {
  it("recusa mensagem vazia ou com mais de 4000 caracteres", () => {
    expect(messageInputSchema.safeParse("   ").success).toBe(false);
    expect(messageInputSchema.safeParse("a".repeat(4001)).success).toBe(false);
    expect(messageInputSchema.safeParse("a".repeat(4000)).success).toBe(true);
  });
});
