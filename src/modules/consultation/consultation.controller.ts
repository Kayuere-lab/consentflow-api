
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import {
  consultationService,
  IdempotencyConflictError,
} from "./consultation.service.js";

export class ConsultationController {
  async create(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const consultation = await consultationService.create(req.body);

      res.status(201).json({
        id: consultation.id,
        status: consultation.status,
        message: "Solicitação registrada com sucesso.",
      });
    } catch (error) {
      if (error instanceof IdempotencyConflictError) {
        res.status(409).json({
          message: error.message,
        });
        return;
      }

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

      next(error);
    }
  }

  async findById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const id = req.params.id as string;

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          id
        )
      ) {
        res.status(400).json({
          message: "ID da solicitação inválido.",
        });
        return;
      }

      const consultation = await consultationService.findById(id);

      if (!consultation) {
        res.status(404).json({
          message: "Solicitação não encontrada.",
        });
        return;
      }

      res.status(200).json(consultation);
    } catch (error) {
      next(error);
    }
  }

  
  async requestConsent(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const id = req.params.id as string;

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      ) {
        res.status(400).json({
          message: "ID da solicitação inválido.",
        });
        return;
      }

      const consultation = await consultationService.requestConsent(id);

      res.status(200).json({
        id: consultation?.id,
        status: consultation?.status,
        message: "Solicitação encaminhada para aguardar consentimento.",
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CONSULTATION_NOT_FOUND") {
          res.status(404).json({
            message: "Solicitação não encontrada.",
          });
          return;
        }

        if (error.message === "CONSULTATION_NOT_IN_RECEIVED_STATUS") {
          res.status(409).json({
            message: "A solicitação não está disponível para iniciar o consentimento.",
        });
        return;
      }
    }

    next(error);
  }
}


  async process(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const id = req.params.id as string;

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      ) {
        res.status(400).json({
          message: "ID da solicitação inválido.",
        });
        return;
      }

      const result = await consultationService.process(id);

      res.status(200).json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CONSULTATION_NOT_FOUND") {
          res.status(404).json({
            message: "Solicitação não encontrada.",
          });
          return;
        }

        if (
          error.message === "CONSULTATION_NOT_AUTHORIZED" ||
          error.message === "CONSULTATION_ALREADY_PROCESSING"
        ) {
          res.status(409).json({
            message: "A solicitação não está disponível para processamento.",
          });
          return;
        }

        if (error.message === "CONSULTATION_MAX_ATTEMPTS_REACHED") {
          res.status(409).json({
            error: "CONSULTATION_MAX_ATTEMPTS_REACHED",
            message: "O limite máximo de tentativas de processamento foi atingido.",
          });
          return;
        }

        if (error.message === "CONSULTATION_PROCESSING_FAILED") {
          res.status(502).json({
            message: "Falha ao processar a consulta.",
          });
          return;
        }
      }

      next(error);

        
    }
        
  }

}

export const consultationController = new ConsultationController();