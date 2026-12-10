import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

/** Encerra a sessão: para consultas, limpa o cache, sai do Supabase e volta ao login. */
export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = useCallback(async () => {
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error("Não foi possível sair. Tente novamente.");
        return;
      }
      await navigate({ to: "/auth", replace: true });
    } finally {
      setSigningOut(false);
    }
  }, [queryClient, navigate]);

  return { signOut, signingOut };
}
