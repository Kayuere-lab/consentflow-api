
import { prisma } from "../../infrastructure/database/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";

interface CreateCallbackData {
  requestId: string;
  payload: Prisma.InputJsonValue;
}

export class CallbackRepository {
  async create(data: CreateCallbackData) {
    return prisma.callbackDelivery.create({
      data: {
        requestId: data.requestId,
        payload: data.payload,
      },
    });
  }

  async findById(id: string) {
    return prisma.callbackDelivery.findUnique({
      where: { id },
    });
  }

  async findByRequestId(requestId: string) {
    return prisma.callbackDelivery.findMany({
      where: { requestId },
      orderBy: { createdAt: "desc" },
    });
  }

  async claimForProcessing(id: string) {
  return prisma.callbackDelivery.updateMany({
    where: {
      id,
      status: {
        in: ["PENDING", "FAILED"],
      },
    },
    data: {
      status: "PROCESSING",
      attemptCount: {
        increment: 1,
      },
      lastError: null,
    },
  });
}

  async markDelivered(id: string, responseStatus: number) {
    return prisma.callbackDelivery.update({
      where: { id },
      data: {
        status: "DELIVERED",
        deliveredAt: new Date(),
        responseStatus,
        lastError: null,
        nextAttemptAt: null,
      },
    });
  }

  async markFailed(id: string, error: string) {
    return prisma.callbackDelivery.update({
      where: { id },
      data: {
        status: "FAILED",
        lastError: error,
      },
    });
  }
}

export const callbackRepository = new CallbackRepository();
