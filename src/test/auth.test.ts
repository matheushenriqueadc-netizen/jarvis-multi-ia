import { describe, expect, it } from "vitest";

import { authErrorMessage, fieldErrors, signInSchema, signUpSchema } from "@/lib/auth";

describe("validação de login e cadastro", () => {
  it("aceita login com e-mail válido e apara espaços", () => {
    const parsed = signInSchema.safeParse({ email: "  ana@exemplo.com ", password: "x" });
    expect(parsed.success && parsed.data.email).toBe("ana@exemplo.com");
  });

  it("recusa login sem senha ou com e-mail inválido", () => {
    expect(signInSchema.safeParse({ email: "ana@exemplo.com", password: "" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "ana", password: "x" }).success).toBe(false);
  });

  it("exige senha de pelo menos 8 caracteres no cadastro", () => {
    const short = signUpSchema.safeParse({
      email: "ana@exemplo.com",
      password: "1234567",
      confirm: "1234567",
    });
    expect(short.success).toBe(false);
    const ok = signUpSchema.safeParse({
      email: "ana@exemplo.com",
      password: "12345678",
      confirm: "12345678",
    });
    expect(ok.success).toBe(true);
  });

  it("exige que as duas senhas do cadastro sejam iguais", () => {
    const parsed = signUpSchema.safeParse({
      email: "ana@exemplo.com",
      password: "12345678",
      confirm: "12345679",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(fieldErrors(parsed.error.issues)).toEqual({ confirm: "As senhas não são iguais." });
    }
  });
});

describe("mensagens de erro de autenticação", () => {
  it("traduz os erros conhecidos do Supabase", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toBe("E-mail ou senha incorretos.");
    expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("Confirme seu e-mail");
  });

  it("nunca repassa o texto original do provedor", () => {
    const message = authErrorMessage({ code: "algo_novo", message: "internal: token=abc" });
    expect(message).toBe("Não foi possível concluir. Tente novamente.");
  });
});
