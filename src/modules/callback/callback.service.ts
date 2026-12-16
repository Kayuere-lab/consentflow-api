
import { Prisma } from "../../generated/prisma/client.js";
import {
  createCallbackSchema,
  type CreateCallbackDTO,
} from "./callback.dto.js";
import { callbackRepository } from "./callback.repository.js";
import { consultationRepository } from "../consultation/consultation.repository.js";

export class CallbackService {
  async create(input: CreateCallbackDTO) {
    const data = createCallbackSchema.parse(input);

    const consultation = await consultationRepository.findById(
      data.requestId
    );

    if (!consultation) {
      throw new Error("CONSULTATION_NOT_FOUND");
    }

    if (consultation.status !== "COMPLETED") {
      throw new Error("CONSULTATION_NOT_COMPLETED");
    }

    const existingCallbacks =
      await callbackRepository.findByRequestId(data.requestId);

    if (existingCallbacks.length > 0) {
      return existingCallbacks[0];
    }

    const payload: Prisma.InputJsonValue = {
      requestId: consultation.id,
      externalReference: consultation.externalReference,
      status: consultation.status,
      resultCode: consultation.resultCode,
      result: consultation.consultationResult,
      completedAt: consultation.completedAt?.toISOString() ?? null,
    };

    return callbackRepository.create({
      requestId: consultation.id,
      payload,
    });
    
    
  }

  async findById(id: string) {
    return callbackRepository.findById(id);
  }

  async findByRequestId(requestId: string) {
    return callbackRepository.findByRequestId(requestId);
  }

  async deliver(id: string) {
    const callback = await callbackRepository.findById(id);

    if (!callback) {
      throw new Error("CALLBACK_NOT_FOUND");
    }

    // Evita reenviar callbacks que já saíram de PENDING.
    if (
      callback.status !== "PENDING" &&
      callback.status !== "FAILED"
    ) {
      return callback;
    }

    const callbackUrl = process.env.CALLBACK_URL;

    if (!callbackUrl) {
      throw new Error("CALLBACK_URL_NOT_CONFIGURED");
    }

    // Reserva o callback para processamento.
    const claimed = await callbackRepository.claimForProcessing(id);

    if (claimed.count === 0) {
      return callbackRepository.findById(id);
    }

    try {
      const response = await fetch(callbackUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(callback.payload),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return callbackRepository.markFailed(
          id,
          `HTTP_${response.status}`,
        );
      }

      return callbackRepository.markDelivered(
        id,
        response.status,
      );
    } catch {
      return callbackRepository.markFailed(
        id,
        "DELIVERY_ERROR",
      );
    }
  }
}

export const callbackService = new CallbackService();
