import { DataQualityFailure } from "../../application/errors/data-quality.failure";
import type { DataQualityKind } from "../../domain/entities/data-quality-record";
import type { DataQualityPage } from "../../domain/repositories/data-quality.repository";
import {
  completenessRecordDtoSchema,
  dataQualityPageDtoSchema,
  dataQualityRegionsDtoSchema,
  timelinessRecordDtoSchema,
  validityRecordDtoSchema,
} from "../api/data-quality.dto";

export function toDataQualityPage(kind: DataQualityKind, response: unknown): DataQualityPage {
  const page = dataQualityPageDtoSchema.safeParse(response);
  if (!page.success) {
    throw contractFailure("Data Quality response has a malformed page envelope.", page.error);
  }

  try {
    switch (kind) {
      case "completeness":
        return {
          kind,
          entries: page.data.data.content.map((entry) =>
            parseEntry(completenessRecordDtoSchema, entry)
          ),
          totalPages: page.data.data.totalPages,
          totalEntries: page.data.data.totalElements,
        };
      case "timeliness":
        return {
          kind,
          entries: page.data.data.content.map((entry) =>
            parseEntry(timelinessRecordDtoSchema, entry)
          ),
          totalPages: page.data.data.totalPages,
          totalEntries: page.data.data.totalElements,
        };
      case "validity":
        return {
          kind,
          entries: page.data.data.content.map((entry) =>
            parseEntry(validityRecordDtoSchema, entry)
          ),
          totalPages: page.data.data.totalPages,
          totalEntries: page.data.data.totalElements,
        };
    }
  } catch (error) {
    if (error instanceof DataQualityFailure) throw error;
    throw contractFailure("Data Quality response contains a malformed entry.", error);
  }
}

export function toDataQualityRegions(response: unknown): readonly string[] {
  const regions = dataQualityRegionsDtoSchema.safeParse(response);
  if (!regions.success) {
    throw contractFailure("Data Quality regions response is malformed.", regions.error);
  }

  return regions.data.data.filter((value) => value !== "");
}

function parseEntry<T>(
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false; error: unknown };
  },
  entry: unknown
): T {
  const parsed = schema.safeParse(entry);
  if (!parsed.success) {
    throw contractFailure("Data Quality response contains a malformed entry.", parsed.error);
  }
  return parsed.data;
}

function contractFailure(message: string, cause: unknown) {
  return new DataQualityFailure("contract", message, { cause });
}
