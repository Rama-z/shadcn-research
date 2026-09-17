import { z } from "zod";

const baseNetworkRecordSchema = z.object({
  id: z.number().finite(),
  date: z.string(),
  vendor: z.string(),
  cellName: z.string(),
  siteId: z.string(),
  siteName: z.string(),
  ci: z.string(),
  neId: z.string(),
  cellNameAlias: z.string(),
  updatedAt: z.string(),
});

export const reference2GRecordDtoSchema = baseNetworkRecordSchema.extend({
  bscName: z.string(),
  lac: z.string(),
  meid: z.string(),
});

export const reference4GRecordDtoSchema = baseNetworkRecordSchema.extend({
  enodebId: z.string(),
  enodebName: z.string(),
  tac: z.string(),
});

export const reference5GRecordDtoSchema = baseNetworkRecordSchema.extend({
  gnodebId: z.string(),
  gnodebName: z.string(),
  tac: z.string(),
});

export const cmZteRecordDtoSchema = z.object({
  id: z.string(),
  cellIdentity: z.string(),
  userLabel: z.string(),
  updatedAt: z.string(),
  gbtsSiteManager: z.string(),
  gbssFunction: z.string(),
  ggsmCell: z.string(),
});

export const referencePageDtoSchema = z.object({
  data: z.object({
    content: z.array(z.unknown()),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});

export const referenceFilterPageDtoSchema = z.object({
  data: z.object({
    content: z.array(z.string()),
    page: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});
