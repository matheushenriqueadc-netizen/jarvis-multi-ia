import { createFileRoute } from "@tanstack/react-router";
import { MailCheck, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { JarvisLogo } from "@/components/jarvis/logo";
import { StatusBadge } from "@/components/jarvis/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  authErrorMessage,
  fieldErrors,
  PASSWORD_MIN_LENGTH,
  signInSchema,
  signUpSchema,
  type AuthField,
} from "@/lib/auth";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => {
    const head = pageHead("Entrar", "Entre ou crie sua conta para acessar o JARVIS Multi-IA.");
    return { meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: AuthPage,
});

type Mode = "signin" | "signup";

const INPUT_CLASS = "h-12 bg-background/60 text-base";

function AuthPage() {
  const navigate = Route.useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Partial<Record<AuthField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  // Quem já tem sessão válida (inclusive ao voltar do link de confirmação) segue para o Painel.
  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void navigate({ to: "/", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setFormError(null);
    setPassword("");
    setConfirm("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const parsed =
      mode === "signin"
        ? signInSchema.safeParse({ email, password })
        : signUpSchema.safeParse({ email, password, confirm });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setSubmitting(true);

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) {
          setFormError(authErrorMessage(error));
          return;
        }
        await navigate({ to: "/", replace: true });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: `${window.location.origin}/auth` },
      });
      if (error) {
        setFormError(authErrorMessage(error));
        return;
      }
      if (data.session) {
        await navigate({ to: "/", replace: true });
        return;
      }
      // Sem sessão: a conta só entra depois da confirmação por e-mail.
      setPassword("");
      setConfirm("");
      setConfirmationSentTo(parsed.data.email);
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const passwordDescribedBy = errors.password
    ? "auth-password-error"
    : mode === "signup"
      ? "auth-password-hint"
      : undefined;

  return (
    <main className="hud-grid flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-3">
          <JarvisLogo className="size-10 shrink-0 text-primary" />
          <div className="leading-tight">
            <p className="font-display text-xl font-semibold tracking-wide">JARVIS</p>
            <p className="hud-label text-muted-foreground">Multi-IA</p>
          </div>
        </div>

        <div className="hud-panel space-y-5 p-5 shadow-glow md:p-6">
          {confirmationSentTo ? (
            <div role="status" className="space-y-4">
              <MailCheck className="size-8 text-primary" aria-hidden="true" />
              <h1 className="text-xl font-semibold tracking-wide">Confira seu e-mail</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Se <span className="break-all text-foreground">{confirmationSentTo}</span> ainda não
                tiver uma conta, enviamos um link de confirmação. Abra o link para ativar a conta e
                depois entre com sua senha.
              </p>
              <Button
                variant="outline"
                className="h-12 w-full"
                onClick={() => {
                  setConfirmationSentTo(null);
                  switchMode("signin");
                }}
              >
                Voltar para entrar
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-wide">
                  {mode === "signin" ? "Entrar" : "Criar conta"}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {mode === "signin"
                    ? "Use seu e-mail e senha para acessar o painel."
                    : "Cadastre um e-mail e uma senha. Você receberá um link de confirmação."}
                </p>
              </div>

              <div
                role="group"
                aria-label="Entrar ou criar conta"
                className="grid grid-cols-2 gap-1 rounded-sm border border-border bg-background/40 p-1"
              >
                {(["signin", "signup"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => switchMode(m)}
                    className={cn(
                      "min-h-11 rounded-sm text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                      mode === m
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m === "signin" ? "Já tenho conta" : "Nova conta"}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
                <Field id="auth-email" label="E-mail" error={errors.email}>
                  <Input
                    id="auth-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={errors.email !== undefined}
                    aria-describedby={errors.email ? "auth-email-error" : undefined}
                    className={INPUT_CLASS}
                  />
                </Field>

                <Field id="auth-password" label="Senha" error={errors.password}>
                  <Input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={errors.password !== undefined}
                    aria-describedby={passwordDescribedBy}
                    className={INPUT_CLASS}
                  />
                  {mode === "signup" && !errors.password ? (
                    <p id="auth-password-hint" className="text-xs text-muted-foreground">
                      Pelo menos {PASSWORD_MIN_LENGTH} caracteres.
                    </p>
                  ) : null}
                </Field>

                {mode === "signup" ? (
                  <Field id="auth-confirm" label="Repita a senha" error={errors.confirm}>
                    <Input
                      id="auth-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      aria-invalid={errors.confirm !== undefined}
                      aria-describedby={errors.confirm ? "auth-confirm-error" : undefined}
                      className={INPUT_CLASS}
                    />
                  </Field>
                ) : null}

                {formError ? (
                  <p
                    role="alert"
                    className="rounded-sm border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    {formError}
                  </p>
                ) : null}

                <Button type="submit" className="h-12 w-full text-base" disabled={submitting}>
                  {submitting ? "Aguarde..." : mode === "signin" ? "Entrar" : "Criar conta"}
                </Button>
              </form>
            </>
          )}
        </div>

        <div className="hud-panel space-y-2 p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">Conta não é conexão com IA</span>
            </p>
            <StatusBadge status="demo" />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Entrar protege o acesso ao seu painel. Nenhum provedor de IA está conectado ainda: as
            respostas do chat continuam simuladas.
          </p>
        </div>
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
