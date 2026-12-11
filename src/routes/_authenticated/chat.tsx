import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Plus, RotateCw, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { z } from "zod";

import { JarvisLogo } from "@/components/jarvis/logo";
import { ModelPicker, ProviderPicker } from "@/components/jarvis/model-picker";
import { StatusBadge } from "@/components/jarvis/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useHydrated } from "@/hooks/use-hydrated";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { getModel, modelsForProvider, PROVIDERS } from "@/services/models";
import { MESSAGE_MAX_LENGTH, messageInputSchema } from "@/services/validation";
import { jarvis, useJarvis, type Message } from "@/store/jarvis-store";

export const Route = createFileRoute("/_authenticated/chat")({
  validateSearch: z.object({ c: z.string().optional() }),
  head: () => pageHead("Chat", "Converse com o JARVIS e escolha o modelo de IA de cada conversa."),
  component: ChatPage,
});

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <li className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] rounded-sm border px-3.5 py-2.5 text-sm leading-relaxed md:max-w-[75%]",
          isUser
            ? "border-primary/40 bg-accent text-accent-foreground"
            : "border-border bg-card text-card-foreground",
        )}
      >
        <p className="hud-label mb-1 text-muted-foreground">
          <span className="sr-only">Mensagem de </span>
          {isUser ? "Você" : "JARVIS"}
          {!isUser && message.demo ? (
            <span className="text-warning"> · resposta simulada</span>
          ) : null}
        </p>
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        {!isUser ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {getModel(message.modelId)?.name ?? message.modelId}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function ChatPage() {
  const { c } = Route.useSearch();
  const navigate = Route.useNavigate();
  const hydrated = useHydrated();
  const { conversations, prefs, pending, errors } = useJarvis();

  const conversation = c ? conversations.find((x) => x.id === c) : undefined;
  const missing = hydrated && c !== undefined && !conversation;

  const [providerId, setProviderId] = useState(PROVIDERS[0]?.id ?? "openrouter");
  const [draftModel, setDraftModel] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const modelId = conversation?.modelId ?? draftModel ?? prefs.defaultModelId;
  const selectedProviderId = getModel(modelId)?.providerId ?? providerId;
  const isPending = conversation ? pending[conversation.id] === true : false;
  const replyError = conversation ? errors[conversation.id] : undefined;
  const messages = conversation?.messages ?? [];

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, isPending, replyError]);

  function changeProvider(next: string) {
    setProviderId(next);
    const firstModel = modelsForProvider(next)[0];
    if (firstModel) changeModel(firstModel.id);
  }

  function changeModel(next: string) {
    const nextProvider = getModel(next)?.providerId;
    if (nextProvider) setProviderId(nextProvider);
    if (conversation) jarvis.setConversationModel(conversation.id, next);
    else setDraftModel(next);
  }

  function newConversation() {
    setDraftModel(null);
    setText("");
    setFormError(null);
    void navigate({ to: ".", search: {} });
  }

  async function submit() {
    if (isPending) return;
    const parsed = messageInputSchema.safeParse(text);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Mensagem inválida.");
      return;
    }
    setFormError(null);
    setText("");

    let id = conversation?.id;
    if (!id) {
      id = jarvis.createConversation(modelId);
      setDraftModel(null);
      void navigate({ to: ".", search: { c: id }, replace: true });
    }
    await jarvis.sendMessage(id, parsed.data);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      prefs.enterToSend &&
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submit();
    }
  }

  const tooLong = text.length > MESSAGE_MAX_LENGTH;

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col">
      <header className="shrink-0 space-y-3 border-b border-border px-4 py-3 md:px-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="hud-label text-primary">Chat</p>
            <h1 className="truncate text-lg font-semibold tracking-wide">
              {conversation?.title ?? "Nova conversa"}
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={newConversation}>
            <Plus aria-hidden="true" />
            Nova conversa
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ProviderPicker value={selectedProviderId} onChange={changeProvider} />
          <ModelPicker providerId={selectedProviderId} value={modelId} onChange={changeModel} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-muted-foreground">
          <StatusBadge status="awaiting_setup" />
          <span>
            OpenRouter e FreeLLMAPI são chamados exclusivamente pelo servidor. Selecione o provedor e configure as respectivas variáveis secretas para habilitar respostas reais.
            {selectedProviderId === "freellmapi"
              ? " Atenção: a instância FreeLLMAPI pode usar provedores pagos, conforme sua configuração."
              : ""}
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6">
        {missing ? (
          <div className="hud-panel p-5 text-sm">
            <p className="font-medium">Conversa não encontrada neste dispositivo.</p>
            <p className="mt-1 text-muted-foreground">
              Ela pode ter sido apagada. Comece uma nova conversa abaixo.
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <JarvisLogo className="size-14 text-primary" />
            <p className="font-display text-lg font-semibold">Como posso ajudar?</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Escolha um modelo e envie uma mensagem. O servidor valida sua sessão antes de consultar o provedor.
            </p>
          </div>
        ) : null}

        <ul role="log" aria-live="polite" aria-label="Mensagens" className="space-y-3">
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
        </ul>

        {isPending ? (
          <p
            role="status"
            className="mt-3 inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground"
          >
            <span className="flex gap-1" aria-hidden="true">
              <span className="size-1.5 animate-jarvis-pulse rounded-full bg-primary" />
              <span className="size-1.5 animate-jarvis-pulse rounded-full bg-primary [animation-delay:0.2s]" />
              <span className="size-1.5 animate-jarvis-pulse rounded-full bg-primary [animation-delay:0.4s]" />
            </span>
            JARVIS está processando…
          </p>
        ) : null}

        {replyError && conversation ? (
          <div
            role="alert"
            className="mt-3 flex flex-col gap-3 rounded-sm border border-destructive/50 bg-destructive/10 p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="flex min-w-0 items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              <span>{replyError}</span>
            </p>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => void jarvis.retry(conversation.id)}
            >
              <RotateCw aria-hidden="true" />
              Tentar novamente
            </Button>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="shrink-0 border-t border-border px-4 py-3 md:px-6" noValidate>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <Textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (formError) setFormError(null);
            }}
            onKeyDown={onKeyDown}
            rows={2}
            aria-label="Mensagem"
            aria-invalid={formError !== null || tooLong}
            aria-describedby="composer-help"
            placeholder="Escreva sua mensagem…"
            className="max-h-40 min-h-12 resize-none bg-background/60 text-base md:text-sm"
          />
          <Button type="submit" size="icon" className="size-12" disabled={isPending || tooLong}>
            <Send aria-hidden="true" />
            <span className="sr-only">Enviar mensagem</span>
          </Button>
        </div>
        <div id="composer-help" className="mt-1.5 flex justify-between gap-3 text-xs">
          <span role={formError ? "alert" : undefined} className={formError || tooLong ? "text-destructive" : "text-muted-foreground"}>
            {formError ??
              (tooLong
                ? `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`
                : prefs.enterToSend
                  ? "Enter envia · Shift+Enter quebra a linha"
                  : "Use o botão para enviar")}
          </span>
          <span className="shrink-0 tabular-nums text-muted-foreground">
            {text.length}/{MESSAGE_MAX_LENGTH}
          </span>
        </div>
      </form>
    </div>
  );
}
