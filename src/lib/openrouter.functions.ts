import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isKnownModel } from "@/services/models";
import { requestOpenRouterCompletion } from "@/services/openrouter-core";

const chatInputSchema = z.object({
  modelId: z.string().min(1).max(160),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(4000),
  })).min(1).max(30),
}).refine(
  (value) => value.messages.reduce((total, message) => total + message.content.length, 0) <= 20_000,
  "A conversa excede o limite permitido.",
);

export const sendOpenRouterMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(chatInputSchema)
  .handler(async ({ data }) => {
    if (!isKnownModel(data.modelId)) {
      throw new Error("O modelo selecionado não está disponível no catálogo.");
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error("OpenRouter ainda não está configurado no servidor. Adicione OPENROUTER_API_KEY aos segredos do ambiente.");
    }

    const result = await requestOpenRouterCompletion({
      apiKey,
      modelId: data.modelId,
      messages: data.messages,
    });

    return { ...result, demo: false as const };
  });
