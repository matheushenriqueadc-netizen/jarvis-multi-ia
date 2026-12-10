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
