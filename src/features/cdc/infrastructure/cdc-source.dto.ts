import { z } from "zod";

const stringRecordSchema = z.record(z.string(), z.string());

export const cdcSourceConfigEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .union([
      z.object({ name: z.string().optional(), config: stringRecordSchema }),
      stringRecordSchema,
      z.null(),
    ])
    .optional(),
});

export const cdcSourceAvailabilityEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z.boolean().optional(),
});

export const cdcSourceSaveEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z.unknown().optional(),
});
