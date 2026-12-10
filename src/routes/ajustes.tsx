import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { ModelPicker } from "@/components/jarvis/model-picker";
import { HudPanel, Page, PageHeader } from "@/components/jarvis/page";
import { SecretCheckForm } from "@/components/jarvis/secret-check-form";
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
import { pageHead } from "@/lib/seo";
import { INTEGRATIONS, type IntegrationInfo } from "@/services/integrations";
import type { IntegrationStatus } from "@/services/types";
import {
  displayNameSchema,
  genericKeySchema,
  openRouterKeySchema,
  zapierWebhookSchema,
} from "@/services/validation";
import { jarvis, usageSummary, useJarvis } from "@/store/jarvis-store";

export const Route = createFileRoute("/ajustes")({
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

function ServerNote({ envVar }: { envVar: string }) {
  return (
    <p className="rounded-sm border border-border bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
      Aguardando configuração no servidor. A chave ficará guardada como segredo do projeto (
      <code className="font-mono text-foreground">{envVar}</code>) e nunca será exposta no
      navegador.
    </p>
  );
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

function SettingsPage() {
  const { conversations } = useJarvis();
  const usage = usageSummary(conversations);
  const openrouter = integration("openrouter");
  const zapier = integration("zapier");
  const glama = integration("glama");

  return (
    <Page className="max-w-3xl">
      <PageHeader
        eyebrow="Ajustes"
        title="Configurações"
        description="Nenhuma integração está conectada ainda. Os campos de chave abaixo são uma prévia: nada é salvo nem enviado por este aplicativo."
      />

      <Section
        id="sec-openrouter"
        title="OpenRouter"
        description="Dá acesso a vários modelos de IA com uma única chave. Será usado para as respostas do chat."
        status={openrouter.status}
      >
        <SecretCheckForm
          label="Chave de API do OpenRouter"
          placeholder="sk-or-…"
          schema={openRouterKeySchema}
        />
        <ServerNote envVar={openrouter.envVar} />
      </Section>

      <Section
        id="sec-zapier"
        title="Zapier"
        description="Permitirá disparar automações a partir das conversas. Nenhuma automação está ativa."
        status={zapier.status}
      >
        <SecretCheckForm
          label="Endereço do webhook do Zapier"
          placeholder="https://hooks.zapier.com/hooks/catch/…"
          schema={zapierWebhookSchema}
          inputType="url"
        />
        <ServerNote envVar={zapier.envVar} />
      </Section>

      <Section
        id="sec-glama"
        title="Glama"
        description="Será usado para consultar a lista atualizada de modelos. Hoje o app mostra um catálogo de exemplo."
        status={glama.status}
      >
        <SecretCheckForm label="Chave de API do Glama" placeholder="Chave do Glama" schema={genericKeySchema} />
        <ServerNote envVar={glama.envVar} />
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
