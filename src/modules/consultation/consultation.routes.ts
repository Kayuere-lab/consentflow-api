import { Router } from "express";
import { consultationController } from "./consultation.controller.js";

const router = Router();

router.post(
  "/",
  consultationController.create.bind(consultationController)
);

router.post(
  "/:id/request-consent",
  consultationController.requestConsent.bind(consultationController)
);

router.post(
  "/:id/process",
  consultationController.process.bind(consultationController)
);

router.get(
  "/:id",
  consultationController.findById.bind(consultationController)
);

export default router;