import { z } from "zod";

export const MESSAGE_MAX_LENGTH = 4000;

export const messageInputSchema = z
  .string()
  .trim()
  .min(1, "Digite uma mensagem antes de enviar.")
  .max(MESSAGE_MAX_LENGTH, `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`);

export const displayNameSchema = z
  .string()
  .trim()
  .max(40, "Use no máximo 40 caracteres.")
  .regex(/^[\p{L}\p{N} .'-]*$/u, "Use apenas letras, números e espaços.");

/** Só conferem o FORMATO. Nenhuma chave é validada com o provedor, salva ou enviada. */
export const openRouterKeySchema = z
  .string()
  .trim()
  .min(1, "Informe a chave para conferir o formato.")
  .regex(/^sk-or-[A-Za-z0-9_-]{20,}$/, "Chaves do OpenRouter começam com “sk-or-”.");

export const zapierWebhookSchema = z
  .string()
  .trim()
  .min(1, "Informe o endereço do webhook.")
  .regex(
    /^https:\/\/hooks\.zapier\.com\/hooks\/catch\/[\w/-]+$/,
    "O endereço deve começar com https://hooks.zapier.com/hooks/catch/",
  );

export const genericKeySchema = z
  .string()
  .trim()
  .min(1, "Informe a chave para conferir o formato.")
  .regex(/^\S{20,200}$/, "A chave deve ter ao menos 20 caracteres, sem espaços.");
