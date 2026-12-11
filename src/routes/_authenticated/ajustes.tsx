import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { ModelPicker } from "@/components/jarvis/model-picker";
import { HudPanel, Page, PageHeader } from "@/components/jarvis/page";
import { SecretFieldPreview } from "@/components/jarvis/secret-field-preview";
import { StatusBadge } from "@/components/jarvis/status-badge";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSignOut } from "@/hooks/use-sign-out";
import { pageHead } from "@/lib/seo";
import { getServerSession } from "@/lib/session.functions";
import { searchGlamaDirectory } from "@/lib/glama.functions";
import { sendZapierEvent } from "@/lib/zapier.functions";
import type { GlamaServerSearchResult } from "@/services/glama-core";
import { INTEGRATIONS, type IntegrationInfo } from "@/services/integrations";
import type { IntegrationStatus } from "@/services/types";
import { displayNameSchema } from "@/services/validation";
import { jarvis, usageSummary, useJarvis } from "@/store/jarvis-store";

export const Route = createFileRoute("/_authenticated/ajustes")({
  head: () =>
    pageHead("Ajustes", "Configure OpenRouter, Zapier, Glama, preferências e acompanhe uso e custos."),
  component: SettingsPage,
});

function Section({
  id,
  title,
  description,
  status,
  children,
}: {
  id: string;
  title: string;
  description: string;
  status?: IntegrationStatus;
  children: ReactNode;
}) {
  return (
    <HudPanel role="region" aria-labelledby={id} className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-semibold tracking-wide">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
        {status ? <StatusBadge status={status} /> : null}
      </div>
      {children}
    </HudPanel>
  );
}

function integration(id: IntegrationInfo["id"]): IntegrationInfo {
  const found = INTEGRATIONS.find((i) => i.id === id);
  if (!found) throw new Error(`Integração desconhecida: ${id}`);
  return found;
}

function PreferencesForm() {
  const { prefs } = useJarvis();
  const [form, setForm] = useState(prefs);
  const [nameError, setNameError] = useState<string | null>(null);

  // As preferências salvas só chegam depois que o navegador carrega o armazenamento local.
  useEffect(() => {
    setForm(prefs);
  }, [prefs]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = displayNameSchema.safeParse(form.displayName);
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    setNameError(null);
    jarvis.updatePrefs({ ...form, displayName: parsed.data });
    toast.success("Preferências salvas neste dispositivo.");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="pref-name">Como o JARVIS deve chamar você</Label>
        <Input
          id="pref-name"
          value={form.displayName}
          onChange={(e) => {
            setForm({ ...form, displayName: e.target.value });
            setNameError(null);
          }}
          autoComplete="given-name"
          placeholder="Seu nome (opcional)"
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? "pref-name-error" : undefined}
          className="h-11 bg-background/60 text-base md:text-sm"
        />
        {nameError ? (
          <p id="pref-name-error" role="alert" className="text-xs text-destructive">
            {nameError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Modelo padrão das novas conversas</p>
        <ModelPicker
          label="Modelo padrão"
          providerId="openrouter"
          value={form.defaultModelId}
          onChange={(defaultModelId) => setForm({ ...form, defaultModelId })}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Label htmlFor="pref-enter" className="leading-relaxed">
          Enviar mensagem com Enter
        </Label>
        <Switch
          id="pref-enter"
          checked={form.enterToSend}
          onCheckedChange={(enterToSend) => setForm({ ...form, enterToSend })}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Label htmlFor="pref-motion" className="leading-relaxed">
          Reduzir animações
        </Label>
        <Switch
          id="pref-motion"
          checked={form.reduceMotion}
          onCheckedChange={(reduceMotion) => setForm({ ...form, reduceMotion })}
        />
      </div>

      <Button type="submit">Salvar preferências</Button>
    </form>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-border bg-background/40 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-display text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function AccountSection() {
  const { user } = Route.useRouteContext();
  const { signOut, signingOut } = useSignOut();
  const checkSession = useServerFn(getServerSession);
  const check = useQuery({
    queryKey: ["server-session", user.id],
    queryFn: () => checkSession(),
    retry: false,
  });
  const validated = check.data?.userId === user.id;

  return (
    <Section
      id="sec-conta"
      title="Conta"
      description="Gerencie sua sessão e confirme que o servidor reconhece sua conta."
    >
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">E-mail</dt>
          <dd className="mt-0.5 break-all">{user.email}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sessão no servidor</dt>
          <dd className="mt-0.5" role="status">
            {check.isPending ? (
              <span className="text-muted-foreground">Verificando...</span>
            ) : validated ? (
              <span className="text-success">Validada pelo servidor</span>
            ) : (
              <span className="text-destructive">
                O servidor não validou a sessão. Saia e entre de novo.
              </span>
            )}
          </dd>
        </div>
      </dl>
      <Button variant="outline" disabled={signingOut} onClick={() => void signOut()}>
        {signingOut ? "Saindo..." : "Sair da conta"}
      </Button>
    </Section>
  );
}


function ZapierSetup() {
  const sendEvent = useServerFn(sendZapierEvent);
  const [testing, setTesting] = useState(false);

  async function testConnection() {
    setTesting(true);
    try {
      await sendEvent({
        data: {
          event: "jarvis.test",
          payload: { source: "JARVIS Multi-IA", event: "connection_test" },
        },
      });
      toast.success("Evento de teste enviado ao Zapier.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível testar o Zapier.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-3">
      <SecretFieldPreview label="Endereço do webhook do Zapier" envVar="ZAPIER_WEBHOOK_URL" />
      <div className="rounded-sm border border-border bg-background/40 p-3 text-sm leading-relaxed">
        <p className="font-medium">Como ativar</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
          <li>No Zapier, crie um Zap com o gatilho Webhooks by Zapier → Catch Hook.</li>
          <li>Copie a URL gerada e salve no ambiente do servidor como ZAPIER_WEBHOOK_URL.</li>
          <li>Adicione uma ação ao Zap e publique-o.</li>
          <li>Volte aqui e envie um teste para validar a entrega.</li>
        </ol>
      </div>
      <Button type="button" variant="outline" onClick={() => void testConnection()} disabled={testing}>
        {testing ? "Enviando teste..." : "Testar conexão com Zapier"}
      </Button>
      <p className="text-xs text-muted-foreground">
        O teste envia apenas um evento técnico. Conversas e mensagens não são compartilhadas automaticamente.
      </p>
    </div>
  );
}

function GlamaDirectorySearch() {
  const searchDirectory = useServerFn(searchGlamaDirectory);
  const [query, setQuery] = useState("");
  const [servers, setServers] = useState<GlamaServerSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  async function search() {
    if (query.trim().length < 2) {
      toast.error("Digite pelo menos dois caracteres para pesquisar.");
      return;
    }
    setSearching(true);
    try {
      const result = await searchDirectory({ data: { query } });
      setServers(result.servers);
      if (result.servers.length === 0) toast.info("Nenhum servidor MCP encontrado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível pesquisar no Glama.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void search();
          }}
          maxLength={120}
          placeholder="Ex.: browser automation, GitHub, database"
          aria-label="Pesquisar servidores MCP no Glama"
        />
        <Button type="button" variant="outline" onClick={() => void search()} disabled={searching}>
          {searching ? "Pesquisando..." : "Pesquisar"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Descoberta apenas: pesquisar não instala nem executa ferramentas MCP. Cada resultado abre sua listagem oficial.
      </p>
      {servers.length > 0 ? (
        <ul className="space-y-2">
          {servers.map((server) => (
            <li key={server.id} className="rounded-sm border border-border bg-background/40 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <a href={server.url} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">
                  {server.name}
                </a>
                {server.isBoosted ? (
                  <span className="text-xs text-muted-foreground">Destaque patrocinado</span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{server.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {server.toolNames.length} ferramentas
                {server.license ? ` · licença ${server.license}` : ""}
                {server.qualityScore !== null ? ` · qualidade do schema ${server.qualityScore}/5` : ""}
              </p>
              {server.repositoryUrl ? (
                <a href={server.repositoryUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-primary underline underline-offset-4">
                  Repositório
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Dados do diretório: <a href="https://glama.ai" target="_blank" rel="noreferrer" className="underline underline-offset-4">Glama</a>.
        A pontuação de qualidade avalia definições de ferramentas, não segurança nem disponibilidade.
      </p>
    </div>
  );
}

function SettingsPage() {
  const { conversations } = useJarvis();
  const usage = usageSummary(conversations);
  const openrouter = integration("openrouter");
  const freellmapi = integration("freellmapi");
  const zapier = integration("zapier");
  const glama = integration("glama");

  return (
    <Page className="max-w-3xl">
      <PageHeader
        eyebrow="Ajustes"
        title="Configurações"
        description="Configure integrações no servidor. As chaves nunca são coletadas nem armazenadas neste navegador."
      />

      <AccountSection />

      <Section
        id="sec-openrouter"
        title="OpenRouter"
        description="Dá acesso a vários modelos de IA com uma única chave. Será usado para as respostas do chat."
        status={openrouter.status}
      >
        <SecretFieldPreview label="Chave de API do OpenRouter" envVar={openrouter.envVar} />
      </Section>

      <Section
        id="sec-freellmapi"
        title="FreeLLMAPI"
        description="Roteia solicitações para provedores compatíveis e tenta alternativas quando um modelo falha. Requer uma instância FreeLLMAPI hospedada e protegida."
        status={freellmapi.status}
      >
        <SecretFieldPreview label="URL base HTTPS do FreeLLMAPI" envVar="FREELLMAPI_BASE_URL" />
        <SecretFieldPreview label="Chave unificada do FreeLLMAPI" envVar="FREELLMAPI_API_KEY" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Configure os dois segredos no servidor. O JARVIS usa o modelo “auto” para deixar o roteador
          escolher entre os modelos disponíveis. A instalação do FreeLLMAPI é single-user e a chave
          será compartilhada pelo servidor; não habilite cadastro público sem quotas por usuário.
          Não exponha o painel administrativo diretamente à internet.
        </p>
      </Section>

      <Section
        id="sec-zapier"
        title="Zapier"
        description="Dispara eventos por webhook seguro. As automações só recebem dados quando uma ação é solicitada."
        status={zapier.status}
      >
        <ZapierSetup />
      </Section>

      <Section
        id="sec-glama"
        title="Glama"
        description="A integração Glama ainda não está ativa; o catálogo disponível no momento é estático e não representa disponibilidade em tempo real."
        status={glama.status}
      >
        <SecretFieldPreview label="Chave de API do Glama" envVar={glama.envVar} />
        <GlamaDirectorySearch />
      </Section>

      <Section
        id="sec-prefs"
        title="Preferências"
        description="Guardadas apenas neste dispositivo."
      >
        <PreferencesForm />
      </Section>

      <Section
        id="sec-uso"
        title="Uso e custos"
        description="Contagem local deste dispositivo. Custos reais só existirão depois de conectar um provedor."
        status="demo"
      >
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Conversas" value={String(usage.conversations)} />
          <Stat label="Mensagens enviadas" value={String(usage.sent)} />
          <Stat label="Respostas simuladas" value={String(usage.demoReplies)} />
          <Stat label="Custo com IA" value="—" />
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Custo indisponível: nenhuma chamada paga foi feita. O modo demonstração não consome
          créditos de nenhum provedor.
        </p>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={conversations.length === 0}>
              Apagar histórico local
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar todas as conversas?</AlertDialogTitle>
              <AlertDialogDescription>
                Todas as conversas guardadas neste dispositivo serão removidas. Não é possível
                desfazer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  jarvis.clearConversations();
                  toast.success("Histórico local apagado.");
                }}
              >
                Apagar tudo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Section>
    </Page>
  );
}
