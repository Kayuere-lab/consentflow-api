import { prisma } from "../../infrastructure/database/prisma.js";

export class ConsentRepository {
  async create(data: {
    requestId: string;
    decision: "AUTHORIZED" | "DENIED";
    noticeVersion: string;
    noticeText: string;
    providerMessageId?: string;
  }) {
    return prisma.consentRecord.create({
      data: {
        requestId: data.requestId,
        decision: data.decision,
        noticeVersion: data.noticeVersion,
        noticeText: data.noticeText,
        providerMessageId: data.providerMessageId,
      },
    });
  }

  async findByRequestId(requestId: string) {
    return prisma.consentRecord.findMany({
      where: { requestId },
      orderBy: { decidedAt: "desc" },
    });
  }

  async findByProviderMessageId(providerMessageId: string) {
    return prisma.consentRecord.findUnique({
      where: { providerMessageId },
    });
  }
}

export const consentRepository = new ConsentRepository();