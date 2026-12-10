/** Estados honestos de integração: "connected" só após validação real no servidor. */
export type IntegrationStatus = "not_configured" | "awaiting_setup" | "demo" | "connected";

export const STATUS_LABEL: Record<IntegrationStatus, string> = {
  not_configured: "Não configurado",
  awaiting_setup: "Aguardando configuração",
  demo: "Demonstração",
  connected: "Conectado",
};

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  modelId: string;
  messages: ChatTurn[];
}

export interface ChatReply {
  content: string;
  modelId: string;
  /** true quando a resposta é simulada e nenhuma IA foi consultada. */
  demo: boolean;
}

/** Contrato único de chat: o mock e a futura integração de servidor implementam a mesma interface. */
export interface ChatAdapter {
  readonly id: string;
  readonly isDemo: boolean;
  send(request: ChatRequest): Promise<ChatReply>;
}

export class IntegrationNotConfiguredError extends Error {
  constructor(integration: string) {
    super(`${integration} ainda não está configurado no servidor.`);
    this.name = "IntegrationNotConfiguredError";
  }
}
