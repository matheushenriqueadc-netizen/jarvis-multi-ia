import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquare, Search, Trash2 } from "lucide-react";
import { z } from "zod";

import { HudPanel, Page, PageHeader } from "@/components/jarvis/page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/seo";
import { getModel } from "@/services/models";
import { jarvis, searchConversations, useJarvis } from "@/store/jarvis-store";

export const Route = createFileRoute("/_authenticated/historico")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => pageHead("Histórico", "Busque e reabra as conversas guardadas neste dispositivo."),
  component: HistoryPage,
});

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

function HistoryPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { conversations } = useJarvis();
  const query = q ?? "";
  const results = searchConversations(conversations, query);

  return (
    <Page>
      <PageHeader
        eyebrow="Histórico"
        title="Conversas"
        description="As conversas ficam guardadas apenas neste dispositivo e navegador. Nenhuma chave ou segredo é guardado."
        actions={
          <Button asChild>
            <Link to="/chat">
              <MessageSquare aria-hidden="true" />
              Nova conversa
            </Link>
          </Button>
        }
      />

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          maxLength={100}
          onChange={(e) => {
            const value = e.target.value;
            void navigate({ to: ".", search: value ? { q: value } : {}, replace: true });
          }}
          aria-label="Buscar conversas"
          placeholder="Buscar por título ou conteúdo…"
          className="h-11 bg-background/60 pl-9 text-base md:text-sm"
        />
      </div>

      <p className="text-xs text-muted-foreground" role="status">
        {results.length} {results.length === 1 ? "conversa" : "conversas"}
        {query ? ` para “${query}”` : ""}
      </p>

      {results.length === 0 ? (
        <HudPanel>
          <p className="text-sm text-muted-foreground">
            {conversations.length === 0
              ? "Você ainda não tem conversas. Inicie uma no Chat."
              : "Nenhuma conversa corresponde à busca."}
          </p>
        </HudPanel>
      ) : (
        <ul className="space-y-2">
          {results.map((c) => (
            <li
              key={c.id}
              className="hud-panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 transition-colors hover:border-primary/60"
            >
              <Link
                to="/chat"
                search={{ c: c.id }}
                className="min-w-0 p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <p className="truncate text-sm font-medium">{c.title}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {dateFormat.format(c.updatedAt)} · {c.messages.length}{" "}
                  {c.messages.length === 1 ? "mensagem" : "mensagens"} ·{" "}
                  {getModel(c.modelId)?.name ?? c.modelId}
                </p>
              </Link>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="mr-2 size-11 shrink-0">
                    <Trash2 aria-hidden="true" />
                    <span className="sr-only">Apagar conversa “{c.title}”</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Apagar esta conversa?</AlertDialogTitle>
                    <AlertDialogDescription>
                      “{c.title}” será removida deste dispositivo. Não é possível desfazer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => jarvis.deleteConversation(c.id)}>
                      Apagar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
