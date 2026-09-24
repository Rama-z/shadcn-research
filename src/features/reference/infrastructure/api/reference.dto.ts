import { z } from "zod";

const stringOrEmpty = z.preprocess(
  (value) => (value === null || value === undefined ? "" : value),
  z.string()
);

const baseNetworkRecordSchema = z.object({
  id: z.number().finite(),
  date: stringOrEmpty,
  vendor: stringOrEmpty,
  cellName: stringOrEmpty,
  siteId: stringOrEmpty,
  siteName: stringOrEmpty,
  ci: stringOrEmpty,
  neId: stringOrEmpty,
  cellNameAlias: stringOrEmpty,
  updatedAt: stringOrEmpty,
});

export const reference2GRecordDtoSchema = baseNetworkRecordSchema.extend({
  bscName: stringOrEmpty,
  lac: stringOrEmpty,
  meid: stringOrEmpty,
});

export const reference4GRecordDtoSchema = baseNetworkRecordSchema.extend({
  enodebId: stringOrEmpty,
  enodebName: stringOrEmpty,
  tac: stringOrEmpty,
});

export const reference5GRecordDtoSchema = baseNetworkRecordSchema.extend({
  gnodebId: stringOrEmpty,
  gnodebName: stringOrEmpty,
  tac: stringOrEmpty,
});

export const cmZteRecordDtoSchema = z.object({
  id: z.string(),
  cellIdentity: stringOrEmpty,
  userLabel: stringOrEmpty,
  updatedAt: stringOrEmpty,
  gbtsSiteManager: stringOrEmpty,
  gbssFunction: stringOrEmpty,
  ggsmCell: stringOrEmpty,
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
    content: z.array(stringOrEmpty),
    page: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});
