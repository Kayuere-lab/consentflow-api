import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
    }
  }
}

export function verifyWebhookSignature(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const secret = process.env.WEBHOOK_SECRET;
  const signature = req.headers["x-webhook-signature"];

  if (!secret) {
    next(new Error("WEBHOOK_SECRET_NOT_CONFIGURED"));
    return;
  }

  if (
    typeof signature !== "string" ||
    !req.rawBody
  ) {
    res.status(401).json({
      message: "Assinatura do webhook ausente ou inválida.",
    });
    return;
  }

  const receivedSignature = signature.replace(/^sha256=/, "");

  if (!/^[a-f0-9]{64}$/i.test(receivedSignature)) {
    res.status(401).json({
      message: "Assinatura do webhook inválida.",
    });
    return;
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(req.rawBody)
    .digest("hex");

  const receivedBuffer = Buffer.from(receivedSignature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (!timingSafeEqual(receivedBuffer, expectedBuffer)) {
    res.status(401).json({
      message: "Assinatura do webhook inválida.",
    });
    return;
  }

  next();
}