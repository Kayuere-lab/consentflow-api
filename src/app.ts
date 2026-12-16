import express from 'express';
import helmet from 'helmet';
import HealthRouter from './routes/health.routes.js';
import ConsultationRouter from './modules/consultation/consultation.routes.js';
import ConsentRouter from './modules/consent/consent.routes.js';
import WebhookRouter from './modules/webhook/webhook.routes.js';
import CallbackRouter from './modules/callback/callback.routes.js';
import CallbackReceiverRouter from "./modules/callback/callback-receiver.routes.js";

const app = express();

app.use(helmet());
app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buf) => {
      Object.assign(req, { rawBody: Buffer.from(buf) });
    },
  })
);

app.use("/health", HealthRouter);
app.use("/api/consultations", ConsultationRouter);
app.use("/api/consultations", ConsentRouter);
app.use("/api/webhooks", WebhookRouter);
app.use("/api/callbacks", CallbackRouter);
app.use("/api/callbacks/receiver", CallbackReceiverRouter);
export default app;