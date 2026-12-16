import { Router } from "express";
import { consentController } from "./consent.controller.js";

const router = Router();

router.post(
  "/:requestId/consent",
  consentController.register.bind(consentController)
);

export default router;