import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { webhookService } from "./webhook.service.js";

export class WebhookController {
  async receive(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const provider = req.params.provider as string;

      const result = await webhookService.receive(provider, req.body);

      res.status(result.duplicate ? 200 : 202).json({
        message: result.duplicate
          ? "Evento já recebido anteriormente."
          : "Evento recebido com sucesso.",
        duplicate: result.duplicate,
        event: result.event,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          message: "Dados inválidos.",
          errors: error.issues,
        });
        return;
      }

      if (error instanceof Error) {
        if (error.message === "INVALID_WEBHOOK_PROVIDER") {
          res.status(400).json({
            message: "Provedor inválido.",
          });
          return;
        }

        if (error.message === "CONSULTATION_NOT_FOUND") {
          res.status(404).json({
            message: "Solicitação não encontrada.",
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

      const result = await webhookService.process(id);

      res.status(200).json({
        message: "Evento processado com sucesso.",
        event: result,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "WEBHOOK_NOT_FOUND") {
          res.status(404).json({
            message: "Evento não encontrado.",
          });
          return;
        }

        if (
          error.message === "WEBHOOK_ALREADY_PROCESSING" ||
          error.message === "WEBHOOK_NOT_PROCESSABLE"
        ) {
          res.status(409).json({
            message: "Evento não pode ser processado neste momento.",
          });
          return;
        }

        if (error.message === "WEBHOOK_PROCESSING_FAILED") {
          res.status(500).json({
            message: "Falha ao processar evento.",
          });
          return;
        }
      }

      next(error);
    }
  }
}

export const webhookController = new WebhookController();