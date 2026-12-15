import { useSyncExternalStore } from "react";
import { z } from "zod";

import { getChatAdapter } from "@/services/chat-service";
import { DEFAULT_MODEL_ID, isSelectableModel } from "@/services/models";
import type { ChatAdapter } from "@/services/types";

/**
 * Estado local do app (conversas e preferências), guardado só neste dispositivo.
 * Nunca guardar chaves, tokens ou endereços de webhook aqui.
 */
const STORAGE_KEY = "jarvis-multi-ia.v1";
const MAX_CONVERSATIONS = 100;

const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  createdAt: z.number(),
  demo: z.boolean(),
  modelId: z.string(),
});

const conversationSchema = z.object({
  id: z.string(),
  title: z.string(),
  modelId: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
  messages: z.array(messageSchema),
});

const preferencesSchema = z.object({
  displayName: z.string().max(40),
  defaultModelId: z.string(),
  enterToSend: z.boolean(),
  reduceMotion: z.boolean(),
});

const persistedSchema = z.object({
  conversations: z.array(conversationSchema),
  prefs: preferencesSchema,
});

export type Message = z.infer<typeof messageSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;

export interface JarvisState {
  conversations: Conversation[];
  prefs: Preferences;
  /** Conversas aguardando resposta (não persistido). */
  pending: Record<string, boolean>;
  /** Último erro por conversa (não persistido). */
  errors: Record<string, string>;
}

export const DEFAULT_PREFS: Preferences = {
  displayName: "",
  defaultModelId: DEFAULT_MODEL_ID,
  enterToSend: true,
  reduceMotion: false,
};

const EMPTY_STATE: JarvisState = {
  conversations: [],
  prefs: DEFAULT_PREFS,
  pending: {},
  errors: {},
};

let state: JarvisState = EMPTY_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = persistedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return;
    const prefs = parsed.data.prefs;
    state = {
      ...EMPTY_STATE,
      conversations: parsed.data.conversations.map((conversation) =>
        isSelectableModel(conversation.modelId)
          ? conversation
          : { ...conversation, modelId: DEFAULT_MODEL_ID },
      ),
      prefs: isSelectableModel(prefs.defaultModelId)
        ? prefs
        : { ...prefs, defaultModelId: DEFAULT_MODEL_ID },
    };
  } catch {
    // Dados corrompidos ou armazenamento indisponível: segue com o estado vazio.
  }
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ conversations: state.conversations, prefs: state.prefs }),
    );
  } catch {
    // Sem espaço ou modo privado: o app continua funcionando só em memória.
  }
}

function setState(next: JarvisState, save: boolean): void {
  state = next;
  if (save) persist();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): JarvisState {
  load();
  return state;
}

function getServerSnapshot(): JarvisState {
  return EMPTY_STATE;
}

export function useJarvis(): JarvisState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function newId(): string {
  return crypto.randomUUID();
}

function makeTitle(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean;
}

function updateConversation(id: string, update: (c: Conversation) => Conversation): void {
  setState(
    {
      ...state,
      conversations: state.conversations
        .map((c) => (c.id === id ? update(c) : c))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    },
    true,
  );
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

async function requestReply(id: string, adapter: ChatAdapter): Promise<void> {
  const conversation = getSnapshot().conversations.find((c) => c.id === id);
  if (!conversation || state.pending[id]) return;

  setState(
    { ...state, pending: { ...state.pending, [id]: true }, errors: without(state.errors, id) },
    false,
  );

  try {
    const reply = await adapter.send({
      modelId: conversation.modelId,
      messages: conversation.messages.map((m) => ({ role: m.role, content: m.content })),
    });
    setState({ ...state, pending: without(state.pending, id) }, false);
    updateConversation(id, (c) => ({
      ...c,
      updatedAt: Date.now(),
      messages: [
        ...c.messages,
        {
          id: newId(),
          role: "assistant",
          content: reply.content,
          createdAt: Date.now(),
          demo: reply.demo,
          modelId: reply.modelId,
        },
      ],
    }));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Não foi possível obter uma resposta.";
    setState(
      {
        ...state,
        pending: without(state.pending, id),
        errors: { ...state.errors, [id]: message },
      },
      false,
    );
  }
}

export const jarvis = {
  createConversation(modelId: string): string {
    load();
    const now = Date.now();
    const conversation: Conversation = {
      id: newId(),
      title: "Nova conversa",
      modelId: isSelectableModel(modelId) ? modelId : DEFAULT_MODEL_ID,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    setState(
      {
        ...state,
        conversations: [conversation, ...state.conversations].slice(0, MAX_CONVERSATIONS),
      },
      true,
    );
    return conversation.id;
  },

  async sendMessage(id: string, text: string, adapter: ChatAdapter = getChatAdapter()) {
    const content = text.trim();
    const conversation = getSnapshot().conversations.find((c) => c.id === id);
    if (!conversation || !content || state.pending[id]) return;

    updateConversation(id, (c) => ({
      ...c,
      title: c.messages.length === 0 ? makeTitle(content) : c.title,
      updatedAt: Date.now(),
      messages: [
        ...c.messages,
        {
          id: newId(),
          role: "user",
          content,
          createdAt: Date.now(),
          demo: false,
          modelId: c.modelId,
        },
      ],
    }));
    await requestReply(id, adapter);
  },

  /** Tenta de novo a última mensagem que ficou sem resposta. */
  async retry(id: string, adapter: ChatAdapter = getChatAdapter()) {
    const conversation = getSnapshot().conversations.find((c) => c.id === id);
    if (conversation?.messages.at(-1)?.role !== "user") return;
    await requestReply(id, adapter);
  },

  setConversationModel(id: string, modelId: string): void {
    if (!isSelectableModel(modelId)) return;
    updateConversation(id, (c) => ({ ...c, modelId }));
  },

  deleteConversation(id: string): void {
    load();
    setState(
      {
        ...state,
        conversations: state.conversations.filter((c) => c.id !== id),
        pending: without(state.pending, id),
        errors: without(state.errors, id),
      },
      true,
    );
  },

  clearConversations(): void {
    load();
    setState({ ...state, conversations: [], pending: {}, errors: {} }, true);
  },

  updatePrefs(prefs: Preferences): void {
    load();
    setState({ ...state, prefs: preferencesSchema.parse(prefs) }, true);
  },

  /** Somente para testes. */
  resetForTests(): void {
    loaded = false;
    state = EMPTY_STATE;
  },
};

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Busca por título e conteúdo das mensagens, ignorando acentos e maiúsculas. */
export function searchConversations(conversations: Conversation[], query: string): Conversation[] {
  const q = normalize(query.trim());
  if (!q) return conversations;
  return conversations.filter(
    (c) =>
      normalize(c.title).includes(q) || c.messages.some((m) => normalize(m.content).includes(q)),
  );
}

export function usageSummary(conversations: Conversation[]) {
  let sent = 0;
  let demoReplies = 0;
  for (const c of conversations) {
    for (const m of c.messages) {
      if (m.role === "user") sent += 1;
      else if (m.demo) demoReplies += 1;
    }
  }
  return { conversations: conversations.length, sent, demoReplies };
}
