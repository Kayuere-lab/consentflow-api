import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { consentService } from "./consent.service.js";

export class ConsentController {
  async register(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const requestId = req.params.requestId as string;

      const consent = await consentService.register(
        requestId,
        req.body
      );
    
      // consentimento registrado com sucesso.
      res.status(201).json({
        id: consent.id,
        requestId: consent.requestId,
        decision: consent.decision,
        decidedAt: consent.decidedAt,
        message: "Consentimento registrado com sucesso.",
      });

    // dados enviados inválidos ou erro de validação.  
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          message: "Dados inválidos.",
          errors: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
        return;
      }
      // socilitação inexistente.
      if (error instanceof Error) {
        if (error.message === "CONSULTATION_NOT_FOUND") {
          res.status(404).json({
            message: "Solicitação não encontrada.",
          });
          return;
        }

        // solicitação não está aguardando consentimento ou consentimento já registrado.
        if (
          error.message === "CONSULTATION_NOT_AWAITING_CONSENT" ||
          error.message === "CONSENT_ALREADY_REGISTERED"
        ) {
          res.status(409).json({
            message: "Não é possível registrar o consentimento nesta solicitação.",
          });
          return;
        }
      }

      next(error);
    }
  }
}

export const consentController = new ConsentController();