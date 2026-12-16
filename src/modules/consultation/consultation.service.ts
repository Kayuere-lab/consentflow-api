import { Prisma } from "../../generated/prisma/client.js";
import {
  createConsultationSchema,
  type CreateConsultationDTO,
} from "./consultation.dto.js";
import { consultationRepository } from "./consultation.repository.js";
import {
  encrypt,
  decrypt,
  getEncryptionKeyVersion,
} from "../../infrastructure/security/encryption.js";
import { consultationProvider } from "../../infrastructure/providers/mock-consultation.provider.js";
import { callbackService } from "../callback/callback.service.js";

export class IdempotencyConflictError extends Error {
  constructor() {
    super(
      "A chave de idempotência já foi utilizada com dados diferentes."
    );
    this.name = "IdempotencyConflictError";
  }
}

export class ConsultationService {
  private validateExistingRequest(
    existing: {
      cpfCiphertext: string;
      phoneCiphertext: string;
      externalReference: string | null;
    },
    data: CreateConsultationDTO
  ): void {
    const sameCpf = decrypt(existing.cpfCiphertext) === data.cpf;
    const samePhone = decrypt(existing.phoneCiphertext) === data.phone;
    const sameReference =
      existing.externalReference === data.externalReference;

    if (!sameCpf || !samePhone || !sameReference) {
      throw new IdempotencyConflictError();
    }
  }

  async create(input: CreateConsultationDTO) {
    const data = createConsultationSchema.parse(input);

    if (data.idempotencyKey) {
      const existing =
        await consultationRepository.findByIdempotencyKey(
          data.idempotencyKey
        );

      if (existing) {
        this.validateExistingRequest(existing, data);
        return existing;
      }
    }

    const encryptedData = {
      cpfCiphertext: encrypt(data.cpf),
      phoneCiphertext: encrypt(data.phone),
      encryptionKeyVersion: getEncryptionKeyVersion(),
      externalReference: data.externalReference,
      idempotencyKey: data.idempotencyKey,
    };

    try {
      return await consultationRepository.create(encryptedData);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        data.idempotencyKey
      ) {
        const existing =
          await consultationRepository.findByIdempotencyKey(
            data.idempotencyKey
          );

        if (existing) {
          this.validateExistingRequest(existing, data);
          return existing;
        }
      }

      throw error;
    }
  }

  async findById(id: string) {
    return consultationRepository.findById(id);
  }

  async requestConsent(id: string) {
    const existing = await consultationRepository.findById(id);

    if (!existing) {
      throw new Error("CONSULTATION_NOT_FOUND");
    }

    if (existing.status !== "RECEIVED") {
      throw new Error("CONSULTATION_NOT_IN_RECEIVED_STATUS");
    }

    return consultationRepository.moveToAwaitingConsent(id);
  }


  async process(id: string) {
    const request = await consultationRepository.findForProcessing(id);

    if (!request) {
      throw new Error("CONSULTATION_NOT_FOUND");
    }

    if (request.status === "COMPLETED") {
      return consultationRepository.findById(id);
    }

    if (
      request.status !== "AUTHORIZED" &&
      request.status !== "FAILED"
    ) {
      throw new Error("CONSULTATION_NOT_AUTHORIZED");
    }

    if (!request.externalReference) {
      throw new Error("CONSULTATION_EXTERNAL_REFERENCE_MISSING");
    }

    const claimed = await consultationRepository.claimForProcessing(id);

    if (!claimed) {
      const current = await consultationRepository.findById(id);

      if (current?.status === "COMPLETED") {
        return current;
      }

      if (current?.status === "PROCESSING") {
        throw new Error("CONSULTATION_ALREADY_PROCESSING");
      }

      throw new Error("CONSULTATION_MAX_ATTEMPTS_REACHED");
    }

    let result;

    // 1. Executa a consulta no provider.
    try {
      result = await consultationProvider.consult({
        cpf: decrypt(request.cpfCiphertext),
        phone: decrypt(request.phoneCiphertext),
        externalReference: request.externalReference,
      });
    } catch {
      await consultationRepository.failProcessing(
        id,
        "PROVIDER_ERROR"
      );

      throw new Error("CONSULTATION_PROCESSING_FAILED");
    }

    // 2. Persiste o resultado da consulta.
    const completedConsultation =
      await consultationRepository.completeProcessing(id, result);

    // 3. Cria e entrega o callback.
    // Falhas nessa etapa não alteram o status da consulta.
    try {
      const callback = await callbackService.create({
        requestId: id,
      });

      await callbackService.deliver(callback.id);
    } catch (error) {
      console.error(
        "Falha ao criar ou entregar callback:",
        error instanceof Error ? error.message : "UNKNOWN_ERROR"
      );
    }

  return completedConsultation;
}

}

export const consultationService = new ConsultationService();