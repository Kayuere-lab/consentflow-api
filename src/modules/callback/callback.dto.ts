
import { z } from "zod";

export const createCallbackSchema = z.object({
  requestId: z.uuid(),
});

export type CreateCallbackDTO = z.infer<typeof createCallbackSchema>;
