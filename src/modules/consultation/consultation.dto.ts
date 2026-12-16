import { z } from "zod";

function isValidCPF(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf)) return false;

  // Rejeita sequências repetidas, como 11111111111.
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const calculateDigit = (base: string, factor: number): number => {
    let sum = 0;

    for (const digit of base) {
      sum += Number(digit) * factor--;
    }

    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  const firstDigit = calculateDigit(cpf.slice(0, 9), 10);
  const secondDigit = calculateDigit(cpf.slice(0, 10), 11);

  return (
    firstDigit === Number(cpf[9]) &&
    secondDigit === Number(cpf[10])
  );
}

export const createConsultationSchema = z.object({
  cpf: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine(isValidCPF, {
      message: "CPF inválido.",
    }),

  phone: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine((value) => /^\d{10,13}$/.test(value), {
      message: "Número de telefone inválido.",
    }),

  externalReference: z
    .string()
    .trim()
    .min(1, "A referência externa é obrigatória.")
    .max(128),

  idempotencyKey: z
    .string()
    .trim()
    .min(8, "A chave de idempotência deve ter pelo menos 8 caracteres.")
    .max(128)
    .optional(),
});

export type CreateConsultationDTO = z.infer<
  typeof createConsultationSchema
>;
