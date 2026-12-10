import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;

const email = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail muito longo.")
  .pipe(z.email("Informe um e-mail válido."));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Informe sua senha.").max(72, "Senha muito longa."),
});

export const signUpSchema = z
  .object({
    email,
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
      .max(72, "A senha pode ter no máximo 72 caracteres."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "As senhas não são iguais.",
  });

export type AuthField = "email" | "password" | "confirm";

/** Primeiro erro de cada campo, para exibir ao lado dele. */
export function fieldErrors(issues: readonly { path: PropertyKey[]; message: string }[]) {
  const out: Partial<Record<AuthField, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if ((key === "email" || key === "password" || key === "confirm") && !out[key]) {
      out[key] = issue.message;
    }
  }
  return out;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  user_already_exists: "Já existe uma conta com este e-mail. Tente entrar.",
  email_exists: "Já existe uma conta com este e-mail. Tente entrar.",
  weak_password: "Senha fraca. Use uma senha mais longa e difícil de adivinhar.",
  signup_disabled: "O cadastro de novas contas está desativado.",
  email_provider_disabled: "O acesso por e-mail e senha está desativado.",
  email_address_invalid: "Este e-mail não foi aceito. Confira o endereço.",
  over_email_send_rate_limit: "Muitos e-mails enviados. Aguarde alguns minutos e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  user_banned: "Esta conta está bloqueada.",
};

/**
 * Mensagem em português para um erro do Supabase Auth.
 * Nunca repassa o texto original do provedor para a tela.
 */
export function authErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const code = "code" in error && typeof error.code === "string" ? error.code : undefined;
    if (code && MESSAGES[code]) return MESSAGES[code];
    const name = "name" in error && typeof error.name === "string" ? error.name : undefined;
    if (name === "AuthRetryableFetchError") {
      return "Sem conexão com o servidor. Verifique a internet e tente de novo.";
    }
  }
  return "Não foi possível concluir. Tente novamente.";
}
