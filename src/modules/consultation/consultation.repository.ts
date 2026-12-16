import { prisma } from "../../infrastructure/database/prisma.js";
import { Prisma } from "../../generated/prisma/client.js"; 

interface CreateConsultationData {
  cpfCiphertext: string;
  phoneCiphertext: string;
  encryptionKeyVersion: string;
  externalReference: string;
  idempotencyKey?: string;
  expiresAt?: Date;
}

export class ConsultationRepository {
  async create(data: CreateConsultationData) {
    return prisma.consultationRequest.create({
      data: {
        cpfCiphertext: data.cpfCiphertext,
        phoneCiphertext: data.phoneCiphertext,
        encryptionKeyVersion: data.encryptionKeyVersion,
        externalReference: data.externalReference,
        idempotencyKey: data.idempotencyKey,
        expiresAt: data.expiresAt,
      },
      select: {
        id: true,
        status: true,
        externalReference: true,
        createdAt: true,
      },
    });
  }

  async findByIdempotencyKey(key: string) {
    return prisma.consultationRequest.findUnique({
      where: {
        idempotencyKey: key,
      },
      select: {
        id: true,
        status: true,
        externalReference: true,
        createdAt: true,
        cpfCiphertext: true,
        phoneCiphertext: true,
      },
    });
  }

  async findById(id: string) {
  return prisma.consultationRequest.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      externalReference: true,
      resultCode: true,
      consultationResult: true,
      processingAttempts: true,
      completedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

  async moveToAwaitingConsent(id: string) {
    const result = await prisma.consultationRequest.updateMany({
      where: {
        id,
        status: "RECEIVED",
      },
      data: {
        status: "AWAITING_CONSENT",
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.findById(id);
  }

  async moveToProcessing(id: string) {
    const result = await prisma.consultationRequest.updateMany({
      where: {
        id,
        status: "AUTHORIZED",
      },
      data: {
        status: "PROCESSING",
      },
    });

    return result.count > 0;
  }


  async findForProcessing(id: string) {
    return prisma.consultationRequest.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        cpfCiphertext: true,
        phoneCiphertext: true,
        externalReference: true,
      },
    });
  }

  async claimForProcessing(id: string) {
  const result = await prisma.consultationRequest.updateMany({
    where: {
      id,
      status: {
        in: ["AUTHORIZED", "FAILED"],
      },
      processingAttempts: {
        lt: 3,
      },
    },
    data: {
      status: "PROCESSING",
      processingAttempts: {
        increment: 1,
      },
    },
  });

  return result.count === 1;
}

  async completeProcessing(
    id: string,
    result: Prisma.InputJsonValue
  ) {
    return prisma.consultationRequest.update({
      where: { id },
      data: {
        status: "COMPLETED",
        consultationResult: result,
        resultCode: "SUCCESS",
        completedAt: new Date(),
      },
      select: {
        id: true,
        status: true,
        resultCode: true,
        consultationResult: true,
        completedAt: true,
      },
    });
  }

  async failProcessing(id: string, resultCode: string) {
    return prisma.consultationRequest.update({
      where: { id },
      data: {
        status: "FAILED",
        resultCode,
        completedAt: new Date(),
      },
    });
  }

}

export const consultationRepository = new ConsultationRepository();
