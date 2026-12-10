import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/jarvis/app-shell";
import { supabase } from "@/integrations/supabase/client";

/**
 * Portão das telas privadas. A sessão do Supabase fica no navegador, então a verificação
 * roda só no cliente (ssr: false). Isto protege as telas; cada função de servidor valida
 * o token por conta própria com requireSupabaseAuth.
 */
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth" });
    }
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
