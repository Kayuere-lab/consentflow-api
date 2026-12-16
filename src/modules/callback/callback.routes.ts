import { Router } from "express";
import { callbackController } from "./callback.controller.js";

const router = Router();

router.post(
  "/",
  callbackController.create.bind(callbackController)
);

router.post(
  "/:id/deliver",
  callbackController.deliver.bind(callbackController),
);

router.get(
  "/request/:requestId",
  callbackController.findByRequestId.bind(callbackController)
);

router.get(
  "/:id",
  callbackController.findById.bind(callbackController)
);

export default router;
