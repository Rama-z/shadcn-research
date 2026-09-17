import { z } from "zod";

const optionalNullableString = z.string().nullable().optional();

const connectorRuntimeTaskDtoSchema = z.object({
  id: z.union([z.string(), z.number()]),
  state: z.string(),
  worker_id: optionalNullableString,
  version: optionalNullableString,
  trace: optionalNullableString,
});

export const connectorRuntimeStatusEnvelopeSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      name: z.string().trim().min(1),
      connector: z.object({
        state: z.string(),
        worker_id: optionalNullableString,
        version: optionalNullableString,
        trace: optionalNullableString,
      }),
      tasks: z.array(connectorRuntimeTaskDtoSchema),
      type: optionalNullableString,
    })
    .nullable()
    .optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});

export const connectorCommandEnvelopeSchema = z.object({
  success: z.boolean().optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});
