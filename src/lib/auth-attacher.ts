import { createMiddleware } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";

/**
 * Envia o token da sessão Supabase no cabeçalho Authorization de cada função de servidor.
 * O token não é confiável por si só: o servidor o valida em requireSupabaseAuth.
 * Sem sessão, nada é enviado e as funções protegidas recusam a chamada.
 */
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
  },
);
