import { z } from "zod";

export const metadataPageDtoSchema = z.object({
  data: z.object({
    content: z.array(z.record(z.string(), z.unknown())),
    page: z.number().int().nonnegative(),
    size: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    last: z.boolean(),
  }),
});

export type MetadataPageDto = z.infer<typeof metadataPageDtoSchema>["data"];

const metadataOptionItemDtoSchema = z.union([
  z.string(),
  z.number(),
  z.record(z.string(), z.unknown()),
]);

const metadataOptionListDtoSchema = z.array(metadataOptionItemDtoSchema);

export const metadataOptionsDtoSchema = z.union([
  metadataOptionListDtoSchema,
  z.object({ data: metadataOptionListDtoSchema }),
  z.object({ data: z.object({ content: metadataOptionListDtoSchema }) }),
]);

export type MetadataOptionsDto = z.infer<typeof metadataOptionsDtoSchema>;
