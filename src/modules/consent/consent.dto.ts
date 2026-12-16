import { z } from "zod";

export const createConsentSchema = z.object({
  decision: z.enum(["AUTHORIZED", "DENIED"]),
  providerMessageId: z
    .string()
    .trim()
    .min(1, "O ID da mensagem é inválido.")
    .max(255)
    .optional(),
});

export type CreateConsentDTO = z.infer<typeof createConsentSchema>;