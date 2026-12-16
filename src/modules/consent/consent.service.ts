import { prisma } from "../../infrastructure/database/prisma.js";
import type { CreateConsentDTO } from "./consent.dto.js";
import { createConsentSchema } from "./consent.dto.js";
import { Prisma } from "../../generated/prisma/client.js";

const NOTICE_VERSION = "1.0";

const NOTICE_TEXT =
  "Autorizo o tratamento dos meus dados pessoais para a realização da consulta solicitada.";

export class ConsentService {
  
async register(requestId: string, input: CreateConsentDTO) {
  const data = createConsentSchema.parse(input);

    try {
      return await prisma.$transaction(async (tx) => {
        const request = await tx.consultationRequest.findUnique({
          where: { id: requestId },
          select: {
            id: true,
            status: true,
          },
        });

        if (!request) {
          throw new Error("CONSULTATION_NOT_FOUND");
        }

        if (request.status !== "AWAITING_CONSENT") {
          throw new Error("CONSULTATION_NOT_AWAITING_CONSENT");
        }

        const existingConsent = await tx.consentRecord.findUnique({
          where: { requestId },
        });

        if (existingConsent) {
          throw new Error("CONSENT_ALREADY_REGISTERED");
        }

        const consent = await tx.consentRecord.create({
          data: {
            requestId,
            decision: data.decision,
            noticeVersion: NOTICE_VERSION,
            noticeText: NOTICE_TEXT,
            providerMessageId: data.providerMessageId,
          },
        });

        await tx.consultationRequest.update({
          where: { id: requestId },
          data: {
            status: data.decision,
          },
        });

        return consent;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new Error("CONSENT_ALREADY_REGISTERED");
      }

      throw error;
    }
  }
 }
 
export const consentService = new ConsentService();