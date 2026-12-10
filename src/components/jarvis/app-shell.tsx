import { getRouteApi, Link } from "@tanstack/react-router";
import {
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { JarvisLogo } from "@/components/jarvis/logo";
import { StatusBadge } from "@/components/jarvis/status-badge";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";
import { useJarvis } from "@/store/jarvis-store";

const NAV: readonly {
  to: "/" | "/chat" | "/historico" | "/ajustes";
  label: string;
  icon: LucideIcon;
}[] = [
  { to: "/", label: "Painel", icon: LayoutDashboard },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/ajustes", label: "Ajustes", icon: Settings },
];

const authenticatedRoute = getRouteApi("/_authenticated");

const ACTIVE_OPTIONS = { exact: true, includeSearch: false } as const;

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <JarvisLogo className="size-8 shrink-0 text-primary" />
      <div className="min-w-0 leading-tight">
        <p className="truncate font-display text-base font-semibold tracking-wide">JARVIS</p>
        <p className="hud-label truncate text-muted-foreground">Multi-IA</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { prefs } = useJarvis();
  const { user } = authenticatedRoute.useRouteContext();
  const { signOut, signingOut } = useSignOut();

  return (
    <div
      className="hud-grid flex h-dvh bg-background text-foreground"
      data-reduce-motion={prefs.reduceMotion ? "true" : "false"}
    >
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>

      <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <Brand />
        </div>
        <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-1 p-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={ACTIVE_OPTIONS}
              className="flex items-center gap-3 rounded-sm border border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-ring data-[status=active]:border-primary/40 data-[status=active]:bg-sidebar-accent data-[status=active]:text-primary"
            >
              <Icon className="size-4.5 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="space-y-2 border-t border-sidebar-border p-4">
          <StatusBadge status="demo" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Sua conta está ativa, mas nenhuma IA foi conectada. As respostas são simuladas.
          </p>
          <div className="border-t border-sidebar-border pt-3">
            <p className="hud-label text-muted-foreground">Conta</p>
            <p className="mt-1 truncate text-xs" title={user.email}>
              {user.email}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              disabled={signingOut}
              onClick={() => void signOut()}
            >
              <LogOut aria-hidden="true" />
              {signingOut ? "Saindo..." : "Sair"}
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-sidebar px-4 md:hidden">
          <Brand />
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status="demo" />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sair da conta"
              disabled={signingOut}
              onClick={() => void signOut()}
            >
              <LogOut aria-hidden="true" />
            </Button>
          </div>
        </header>

        <main id="conteudo" className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>

        <nav
          aria-label="Navegação principal"
          className="grid shrink-0 grid-cols-4 border-t border-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={ACTIVE_OPTIONS}
              className="flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-xs font-medium text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[status=active]:border-primary data-[status=active]:text-primary"
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
