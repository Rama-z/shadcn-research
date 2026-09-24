// Data mentah yang diberikan oleh API

import { z } from "zod";

const stringOrEmpty = z.preprocess(
  (value) => (value === null || value === undefined ? "" : value),
  z.string()
);

const numberOrNull = z.preprocess(
  (value) => (value === null || value === undefined ? null : value),
  z.number().finite().nullable()
);

const baseRecordSchema = z.object({
  id: z.number().finite(),
  timestamp: numberOrNull,
  filename: stringOrEmpty,
  ipSource: stringOrEmpty,
  region: stringOrEmpty,
  vendor: stringOrEmpty,
  category: stringOrEmpty,
  neType: stringOrEmpty,
});

export const completenessRecordDtoSchema = baseRecordSchema.extend({
  rule: stringOrEmpty,
  count: numberOrNull,
  expectedCount: numberOrNull,
  result: numberOrNull,
});

export const timelinessRecordDtoSchema = baseRecordSchema.extend({
  ipSource: stringOrEmpty,
  createdTime: numberOrNull,
  startTime: numberOrNull,
  endTime: numberOrNull,
  processingTime: numberOrNull,
  endToEndTime: numberOrNull,
});

export const validityRecordDtoSchema = baseRecordSchema.extend({
  ipSource: stringOrEmpty,
  count: numberOrNull,
  expectedCount: numberOrNull,
  result: numberOrNull,
});

export const dataQualityPageDtoSchema = z.object({
  data: z.object({
    content: z.array(z.unknown()),
    totalPages: z.number().finite(),
    totalElements: z.number().finite(),
  }),
});

export const dataQualityRegionsDtoSchema = z.object({
  data: z.array(stringOrEmpty),
});
