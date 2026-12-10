import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Cpu, MessageSquare, Plug, Settings, Zap, type LucideIcon } from "lucide-react";

import { HudPanel, Page, PageHeader } from "@/components/jarvis/page";
import { StatusBadge } from "@/components/jarvis/status-badge";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { pageHead } from "@/lib/seo";
import { connectedCount, INTEGRATIONS } from "@/services/integrations";
import { DEMO_MODELS } from "@/services/models";
import type { IntegrationStatus } from "@/services/types";
import { useJarvis } from "@/store/jarvis-store";

export const Route = createFileRoute("/_authenticated/")({
  head: () =>
    pageHead("Painel", "Visão geral do JARVIS Multi-IA: provedores, modelos, conversas e automações."),
  component: Dashboard,
});

function greeting(hour: number): string {
  if (hour < 5) return "Boa noite";
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  detail,
  status,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  status?: IntegrationStatus;
}) {
  return (
    <HudPanel className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {status ? <StatusBadge status={status} /> : null}
      </div>
      <div>
        <p className="font-display text-3xl font-semibold tabular-nums">{value}</p>
        <p className="mt-1 text-sm font-medium">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>
      </div>
    </HudPanel>
  );
}

function Dashboard() {
  const hydrated = useHydrated();
  const { conversations, prefs } = useJarvis();
  const hello = hydrated ? greeting(new Date().getHours()) : "Olá";
  const name = prefs.displayName.trim();
  const recent = conversations.slice(0, 3);

  return (
    <Page>
      <PageHeader
        eyebrow="Painel"
        title={name ? `${hello}, ${name}.` : `${hello}.`}
        description="JARVIS à disposição. Converse com vários modelos de IA em um só lugar."
        actions={
          <>
            <Button asChild>
              <Link to="/chat">
                <MessageSquare aria-hidden="true" />
                Iniciar conversa
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/ajustes">
                <Settings aria-hidden="true" />
                Abrir ajustes
              </Link>
            </Button>
          </>
        }
      />

      <HudPanel
        role="status"
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 shadow-glow"
      >
        <div className="min-w-0">
          <p className="hud-label text-muted-foreground">Status do sistema</p>
          <p className="mt-1 font-display text-lg font-semibold">Modo demonstração ativo</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Você entrou na sua conta, mas isso não conecta nenhuma IA: nenhum provedor foi
            configurado e as respostas do chat são simuladas.
          </p>
        </div>
        <StatusBadge status="demo" />
      </HudPanel>

      <section aria-label="Resumo" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          icon={Plug}
          label="Provedores conectados"
          value={`${connectedCount()}/${INTEGRATIONS.length}`}
          detail="OpenRouter, Zapier e Glama aguardam configuração."
          status="not_configured"
        />
        <SummaryCard
          icon={Cpu}
          label="Modelos disponíveis"
          value={String(DEMO_MODELS.length)}
          detail="Catálogo de exemplo, não consultado no provedor."
          status="demo"
        />
        <SummaryCard
          icon={Bot}
          label="Conversas recentes"
          value={String(conversations.length)}
          detail="Guardadas apenas neste dispositivo."
        />
        <SummaryCard
          icon={Zap}
          label="Automações"
          value="0"
          detail="Disponíveis depois de conectar o Zapier."
          status="not_configured"
        />
      </section>

      <section aria-labelledby="recentes" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recentes" className="text-lg font-semibold tracking-wide">
            Últimas conversas
          </h2>
          <Link
            to="/historico"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Ver histórico
          </Link>
        </div>
        {recent.length === 0 ? (
          <HudPanel>
            <p className="text-sm text-muted-foreground">
              Nenhuma conversa ainda. Inicie uma para vê-la aqui.
            </p>
          </HudPanel>
        ) : (
          <ul className="space-y-2">
            {recent.map((c) => (
              <li key={c.id}>
                <Link
                  to="/chat"
                  search={{ c: c.id }}
                  className="hud-panel block p-4 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <p className="truncate text-sm font-medium">{c.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {c.messages.length} {c.messages.length === 1 ? "mensagem" : "mensagens"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
