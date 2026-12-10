import { beforeEach, describe, expect, it } from "vitest";

import { createMockChatAdapter } from "@/services/mock-chat-adapter";
import { DEFAULT_MODEL_ID } from "@/services/models";
import {
  messageInputSchema,
  openRouterKeySchema,
  zapierWebhookSchema,
} from "@/services/validation";
import { jarvis, searchConversations, type Conversation } from "@/store/jarvis-store";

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
    jarvis.setConversationModel(id, "anthropic/claude-3.5-sonnet");
    await jarvis.sendMessage(id, "Olá", adapter);
    expect(stored().conversations[0]?.messages[1]?.modelId).toBe("anthropic/claude-3.5-sonnet");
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

  it("confere apenas o formato das chaves", () => {
    expect(openRouterKeySchema.safeParse("sk-or-v1-" + "a".repeat(32)).success).toBe(true);
    expect(openRouterKeySchema.safeParse("sk-abc").success).toBe(false);
    expect(zapierWebhookSchema.safeParse("https://hooks.zapier.com/hooks/catch/1/abc").success).toBe(true);
    expect(zapierWebhookSchema.safeParse("http://exemplo.com/hook").success).toBe(false);
  });
});
