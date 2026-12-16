import { prisma } from "../../infrastructure/database/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";

interface CreateWebhookData {
  provider: string;
  providerEventId: string;
  requestId?: string;
  payload: Prisma.InputJsonValue;
}

export class WebhookRepository {
  async create(data: CreateWebhookData) {
    return prisma.webhookEvent.create({
      data: {
        provider: data.provider,
        providerEventId: data.providerEventId,
        requestId: data.requestId,
        payload: data.payload,
      },
      select: {
        id: true,
        provider: true,
        providerEventId: true,
        status: true,
        receivedAt: true,
      },
    });
  }

  async findByProviderEventId(provider: string, providerEventId: string) {
    return prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider,
          providerEventId,
        },
      },
      select: {
        id: true,
        provider: true,
        providerEventId: true,
        status: true,
        receivedAt: true,
      },
    });
  }

  async consultationExists(requestId: string) {
    const consultation = await prisma.consultationRequest.findUnique({
      where: { id: requestId },
      select: { id: true },
    });

    return consultation !== null;
  }

  async findById(id: string) {
  return prisma.webhookEvent.findUnique({
    where: { id },
  });
}

  async claimForProcessing(id: string) {
    return prisma.webhookEvent.updateMany({
      where: {
        id,
        status: "RECEIVED",
      },
      data: {
        status: "PROCESSING",
      },
    });
  }

  async markProcessed(id: string) {
    return prisma.webhookEvent.update({
      where: { id },
      data: {
        status: "PROCESSED",
        processedAt: new Date(),
        lastError: null,
      },
    });
  }

  async markFailed(id: string, error: string) {
    return prisma.webhookEvent.update({
      where: { id },
      data: {
        status: "FAILED",
        lastError: error,
      },
    });
  }
}

export const webhookRepository = new WebhookRepository();