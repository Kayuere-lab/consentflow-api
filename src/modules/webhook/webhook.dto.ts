import { z } from "zod";

export const receiveWebhookSchema = z.object({
  providerEventId: z.string().min(1).max(255),
  requestId: z.uuid().optional(),
  payload: z.record(z.string(), z.unknown()),
});

export type ReceiveWebhookDTO = z.infer<typeof receiveWebhookSchema>;