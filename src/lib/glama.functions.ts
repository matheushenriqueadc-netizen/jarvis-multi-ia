import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { searchGlamaServers } from "@/services/glama-core";

const searchInputSchema = z.object({
  query: z.string().trim().min(2).max(120),
}).strict();

export const searchGlamaDirectory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(searchInputSchema)
  .handler(async ({ data }) => {
    const apiKey = process.env.GLAMA_API_KEY;
    if (!apiKey) {
      throw new Error("Glama ainda não está configurado. Adicione GLAMA_API_KEY aos segredos do servidor.");
    }

    return searchGlamaServers({ apiKey, query: data.query, first: 10 });
  });
