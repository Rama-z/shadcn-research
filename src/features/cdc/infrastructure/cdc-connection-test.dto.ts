import { z } from "zod";

export const connectionTestEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .object({
      connected: z.boolean().optional(),
      error: z.string().optional(),
    })
    .nullable()
    .optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});
