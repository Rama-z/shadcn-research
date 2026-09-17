import { z } from "zod";

export const cdcDatabaseDestinationSaveEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: z.unknown().optional(),
});

const cdcDestinationConfigDataSchema = z.union([
  z.object({
    name: z.string().optional(),
    config: z.record(z.string(), z.string()),
  }),
  z.record(z.string(), z.string()),
]);

export const cdcDestinationConfigEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  data: cdcDestinationConfigDataSchema.nullable().optional(),
  error: z.object({ message: z.string().optional() }).nullable().optional(),
  message: z.string().optional(),
});
