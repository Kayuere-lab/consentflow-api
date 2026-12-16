import { Prisma } from "../../generated/prisma/client.js";
import {
  receiveWebhookSchema,
  type ReceiveWebhookDTO,
} from "./webhook.dto.js";
import { webhookRepository } from "./webhook.repository.js";

export class WebhookService {
  async receive(provider: string, input: ReceiveWebhookDTO) {
    if (!/^[a-z0-9_-]{2,50}$/i.test(provider)) {
      throw new Error("INVALID_WEBHOOK_PROVIDER");
    }

    const data = receiveWebhookSchema.parse(input);

    if (
      data.requestId &&
      !(await webhookRepository.consultationExists(data.requestId))
    ) {
      throw new Error("CONSULTATION_NOT_FOUND");
    }

    try {
      const event = await webhookRepository.create({
        provider,
        providerEventId: data.providerEventId,
        requestId: data.requestId,
        payload: data.payload as Prisma.InputJsonValue,
      });

      return { event, duplicate: false };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const existing = await webhookRepository.findByProviderEventId(
          provider,
          data.providerEventId
        );

        if (existing) {
          return { event: existing, duplicate: true };
        }
      }

      throw error;
    }
  }

  async process(id: string) {
    const event = await webhookRepository.findById(id);

    if (!event) {
      throw new Error("WEBHOOK_NOT_FOUND");
    }

    if (event.status === "PROCESSED") {
      return event;
    }

    if (event.status === "PROCESSING") {
      throw new Error("WEBHOOK_ALREADY_PROCESSING");
    }

    if (event.status !== "RECEIVED") {
      throw new Error("WEBHOOK_NOT_PROCESSABLE");
    }

    const claimed = await webhookRepository.claimForProcessing(id);

    if (claimed.count === 0) {
      const currentEvent = await webhookRepository.findById(id);

      if (currentEvent?.status === "PROCESSING") {
        throw new Error("WEBHOOK_ALREADY_PROCESSING");
      }

      throw new Error("WEBHOOK_NOT_PROCESSABLE");
    }

    try {
    // Neste protótipo, o processamento consiste em validar
    // o registro recebido e concluir seu ciclo de vida.
      const processedEvent = await webhookRepository.markProcessed(id);

      return processedEvent;
    } catch {
      await webhookRepository.markFailed(
        id,
        "Falha durante o processamento do evento."
      );

      throw new Error("WEBHOOK_PROCESSING_FAILED");
    }
  }
}

export const webhookService = new WebhookService();