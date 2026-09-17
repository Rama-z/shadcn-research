import { z } from "zod";

const baseRecordSchema = z.object({
  id: z.number().finite(),
  timestamp: z.number().finite(),
  filename: z.string().nullable(),
  ipSource: z.string().nullable(),
  region: z.string(),
  vendor: z.string(),
  category: z.string(),
  neType: z.string(),
});

export const completenessRecordDtoSchema = baseRecordSchema.extend({
  rule: z.string(),
  count: z.number().finite(),
  expectedCount: z.number().finite(),
  result: z.number().finite(),
});

export const timelinessRecordDtoSchema = baseRecordSchema.extend({
  ipSource: z.string(),
  createdTime: z.number().finite(),
  startTime: z.number().finite(),
  endTime: z.number().finite(),
  processingTime: z.number().finite(),
  endToEndTime: z.number().finite(),
});

export const validityRecordDtoSchema = baseRecordSchema.extend({
  ipSource: z.string(),
  count: z.number().finite(),
  expectedCount: z.number().finite(),
  result: z.number().finite(),
});

export const dataQualityPageDtoSchema = z.object({
  data: z.object({
    content: z.array(z.unknown()),
    totalPages: z.number().finite(),
    totalElements: z.number().finite(),
  }),
});

export const dataQualityRegionsDtoSchema = z.object({
  data: z.array(z.string()),
});
