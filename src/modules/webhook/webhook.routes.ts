import { Router } from "express";
import { webhookController } from "./webhook.controller.js";
import { verifyWebhookSignature } from "./webhook-auth.middleware.js";

const router = Router();

router.post(
  "/:provider",
  verifyWebhookSignature,
  webhookController.receive.bind(webhookController)
);

router.post(
  "/events/:id/process",
  webhookController.process.bind(webhookController)
);

export default router;