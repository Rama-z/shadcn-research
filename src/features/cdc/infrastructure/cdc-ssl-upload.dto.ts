import { z } from "zod";

export const cdcSslUploadEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .object({
      path: z.string().optional(),
    })
    .nullable()
    .optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});
