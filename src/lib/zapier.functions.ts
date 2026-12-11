import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { postZapierWebhook } from "@/services/zapier-core";

const zapierInputSchema = z.object({
  event: z.enum(["jarvis.test", "conversation.completed"]),
  payload: z.record(z.string(), z.unknown()),
}).refine(
  (value) => JSON.stringify(value.payload).length <= 8000,
  "O evento excede o limite permitido.",
);

export const sendZapierEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(zapierInputSchema)
  .handler(async ({ data }) => {
    const webhookUrl = process.env.ZAPIER_WEBHOOK_URL;
    if (!webhookUrl) {
      throw new Error("Zapier ainda não está configurado. Adicione ZAPIER_WEBHOOK_URL aos segredos do servidor.");
    }

    await postZapierWebhook({
      webhookUrl,
      event: data.event,
      payload: data.payload,
    });

    return { delivered: true as const, event: data.event };
  });

export const getZapierServerStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({
    configured: Boolean(process.env.ZAPIER_WEBHOOK_URL),
  }));
