
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { callbackService } from "./callback.service.js";

export class CallbackController {
  async create(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const callback = await callbackService.create(req.body);

      res.status(201).json({
        id: callback.id,
        requestId: callback.requestId,
        status: callback.status,
        message: "Callback registrado com sucesso.",
      });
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

      if (error instanceof Error) {
        if (error.message === "CONSULTATION_NOT_FOUND") {
          res.status(404).json({
            message: "Solicitação não encontrada.",
          });
          return;
        }

        if (error.message === "CONSULTATION_NOT_COMPLETED") {
          res.status(409).json({
            message: "A solicitação ainda não foi concluída.",
          });
          return;
        }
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
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      ) {
        res.status(400).json({
          message: "ID do callback inválido.",
        });
        return;
      }

      const callback = await callbackService.findById(id);

      if (!callback) {
        res.status(404).json({
          message: "Callback não encontrado.",
        });
        return;
      }

      res.status(200).json(callback);
    } catch (error) {
      next(error);
    }
  }

  async findByRequestId(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const requestId = req.params.requestId as string;

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)
      ) {
        res.status(400).json({
          message: "ID da solicitação inválido.",
        });
        return;
      }

      const callbacks = await callbackService.findByRequestId(requestId);

      res.status(200).json(callbacks);
    } catch (error) {
      next(error);
    }
  }

    async deliver(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (typeof id !== "string" || !/^[0-9a-fA-F-]{36}$/.test(id)) {
        return res.status(400).json({
          error: "INVALID_CALLBACK_ID",
        });
      }

      const callback = await callbackService.deliver(id);

      return res.status(200).json(callback);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CALLBACK_NOT_FOUND") {
        return res.status(404).json({
          error: error.message,
        });
      }

      if (error.message === "CALLBACK_URL_NOT_CONFIGURED") {
        return res.status(500).json({
          error: error.message,
        });
      }
    }

      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR",
      });
    }
  }
}

export const callbackController = new CallbackController();
