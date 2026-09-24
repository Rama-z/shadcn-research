import type { ReferenceNetwork } from "../../domain/entities/reference-record";
import type {
  CmZtePage,
  ReferenceFilterPage,
  ReferenceNetworkPage,
} from "../../domain/repositories/reference.repository";
import { ReferenceFailure } from "../../application/errors/reference.failure";
import {
  cmZteRecordDtoSchema,
  reference2GRecordDtoSchema,
  reference4GRecordDtoSchema,
  reference5GRecordDtoSchema,
  referenceFilterPageDtoSchema,
  referencePageDtoSchema,
} from "../api/reference.dto";

export function toReferenceNetworkPage(
  network: ReferenceNetwork,
  response: unknown
): ReferenceNetworkPage {
  const page = parsePage(response);

  try {
    switch (network) {
      case "2g":
        return {
          network,
          entries: page.content.map((entry) => reference2GRecordDtoSchema.parse(entry)),
          totalPages: page.totalPages,
          totalEntries: page.totalElements,
        };
      case "4g":
        return {
          network,
          entries: page.content.map((entry) => reference4GRecordDtoSchema.parse(entry)),
          totalPages: page.totalPages,
          totalEntries: page.totalElements,
        };
      case "5g":
        return {
          network,
          entries: page.content.map((entry) => reference5GRecordDtoSchema.parse(entry)),
          totalPages: page.totalPages,
          totalEntries: page.totalElements,
        };
    }
  } catch (error) {
    throw contractFailure("Reference response contains a malformed network entry.", error);
  }
}

export function toCmZtePage(response: unknown): CmZtePage {
  const page = parsePage(response);

  try {
    return {
      entries: page.content.map((entry) => cmZteRecordDtoSchema.parse(entry)),
      totalPages: page.totalPages,
      totalEntries: page.totalElements,
    };
  } catch (error) {
    throw contractFailure("Reference response contains a malformed CM-ZTE entry.", error);
  }
}

export function toReferenceFilterPage(response: unknown): ReferenceFilterPage {
  const parsed = referenceFilterPageDtoSchema.safeParse(response);
  if (!parsed.success) {
    throw contractFailure("Reference filter response is malformed.", parsed.error);
  }

  return {
    values: parsed.data.data.content.filter((value) => value !== ""),
    pageIndex: parsed.data.data.page,
    totalPages: parsed.data.data.totalPages,
    totalEntries: parsed.data.data.totalElements,
  };
}

function parsePage(response: unknown) {
  const parsed = referencePageDtoSchema.safeParse(response);
  if (!parsed.success) {
    throw contractFailure("Reference response has a malformed page envelope.", parsed.error);
  }
  return parsed.data.data;
}

function contractFailure(message: string, cause: unknown) {
  return new ReferenceFailure("contract", message, { cause });
}
