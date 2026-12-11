import { z } from "zod";

const emptyInput = z.object({}).strict();

const zapierEventInput = z.object({
  event: z.enum(["jarvis.test", "conversation.completed"]),
  payload: z.record(z.string(), z.unknown()),
}).strict().refine(
  (input) => {
    try {
      return JSON.stringify(input.payload).length <= 8000;
    } catch {
      return false;
    }
  },
  "O evento excede o limite permitido.",
);

export type McpPermission = "read" | "external_write";

export interface McpToolDefinition {
  name: string;
  description: string;
  permission: McpPermission;
  requiresApproval: boolean;
  inputSchema: z.ZodType;
}

/**
 * Registry explícito e fail-closed. Nenhuma ferramenta é executada por este
 * módulo: ele apenas descreve e valida as capacidades que um runtime MCP
 * hospedado poderá expor depois de conectado.
 */
const tools: readonly McpToolDefinition[] = [
  {
    name: "jarvis.get_status",
    description: "Retorna informações não sensíveis sobre as capacidades do JARVIS.",
    permission: "read",
    requiresApproval: false,
    inputSchema: emptyInput,
  },
  {
    name: "jarvis.list_models",
    description: "Lista os modelos de IA disponíveis no catálogo local do JARVIS.",
    permission: "read",
    requiresApproval: false,
    inputSchema: emptyInput,
  },
  {
    name: "jarvis.send_zapier_event",
    description: "Envia um evento permitido para o webhook Zapier configurado no servidor.",
    permission: "external_write",
    requiresApproval: true,
    inputSchema: zapierEventInput,
  },
];

export function listMcpTools(): readonly McpToolDefinition[] {
  return tools;
}

export function getMcpTool(name: string): McpToolDefinition | undefined {
  return tools.find((tool) => tool.name === name);
}

export function validateMcpToolInput(name: string, input: unknown): unknown {
  const tool = getMcpTool(name);
  if (!tool) {
    throw new Error("Esta ferramenta MCP não é permitida.");
  }

  return tool.inputSchema.parse(input);
}
