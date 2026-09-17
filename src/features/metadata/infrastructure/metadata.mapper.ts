import { MetadataFailure } from "../application/metadata.failure";
import type {
  MetadataCategory,
  MetadataGroup,
  MetadataReference,
  MetadataRow,
} from "../domain/metadata-catalog";
import { metadataPageDtoSchema, type MetadataPageDto } from "./metadata.dto";

type MetadataRecord = Record<string, unknown>;
type MutableMetadataRow = Omit<MetadataRow, "references"> & {
  references?: MetadataReference[];
};

const isRecord = (value: unknown): value is MetadataRecord =>
  typeof value === "object" && value !== null;

const asText = (value: unknown) => {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();

    return text.length > 0 ? text : undefined;
  }

  return undefined;
};

const readText = (record: MetadataRecord, keys: string[]) => {
  for (const key of keys) {
    const value = asText(record[key]);

    if (value) {
      return value;
    }
  }

  return undefined;
};

const readTextWithMetadata = (record: MetadataRecord, keys: string[]) => {
  const directValue = readText(record, keys);

  if (directValue) {
    return directValue;
  }

  const metadata = record.metadata;

  return isRecord(metadata) ? readText(metadata, keys) : undefined;
};

const readArray = (record: MetadataRecord, keys: string[]) => {
  for (const key of keys) {
    if (Array.isArray(record[key])) {
      return record[key];
    }
  }

  return undefined;
};

const toSlug = (value: string) =>
  value
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "metadata";

const normalizeCategories = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((category) => {
      if (isRecord(category)) {
        return readText(category, ["name", "label", "category"]);
      }

      return asText(category);
    })
    .filter((category): category is string => Boolean(category));
};

const normalizeReferenceRow = (
  value: unknown,
  fallbackId: string,
  fallbackMetric = "Metadata"
): MetadataReference => {
  const record = isRecord(value) ? value : {};

  return {
    id: readText(record, ["id", "referenceId"]) ?? fallbackId,
    description:
      readTextWithMetadata(record, [
        "outputField",
        "description",
        "metadataName",
        "metadata",
        "name",
        "metric",
        "model",
      ]) ?? fallbackMetric,
    source: readTextWithMetadata(record, ["sourceType", "source", "sourceName", "vendor"]) ?? "-",
    field: readTextWithMetadata(record, ["sourceField", "field", "fieldName", "model"]) ?? "-",
    type: readTextWithMetadata(record, ["type", "dataType", "valueType"]) ?? "-",
    ...(record.neName !== undefined
      ? { neName: record.neName === null ? null : (asText(record.neName) ?? null) }
      : {}),
    ...(record.remarks !== undefined ? { remarks: asText(record.remarks) ?? null } : {}),
  };
};

const normalizeMainRow = (
  value: unknown,
  fallbackId: string,
  fallbackMetric = "Metadata"
): MutableMetadataRow => {
  const record = isRecord(value) ? value : {};
  const vendor = readTextWithMetadata(record, ["vendor"]);
  const recordTechnology = readTextWithMetadata(record, [
    "technology",
    "technologyType",
    "networkType",
    "neType",
  ]);
  const metric =
    readTextWithMetadata(record, [
      "metric",
      "model",
      "metadataModel",
      "displayName",
      "name",
      "neType",
      "metadataName",
      "metadata",
      "description",
    ]) ??
    ([vendor, recordTechnology].filter((value): value is string => Boolean(value)).join(" ") ||
      fallbackMetric);
  const vendorTechnologyIdentifier = [vendor, recordTechnology]
    .filter((value): value is string => Boolean(value))
    .join("_")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const identifier =
    readTextWithMetadata(record, ["identifier", "metadataKey", "key", "code", "slug", "name"]) ??
    (vendorTechnologyIdentifier || metric);
  const technology = recordTechnology ?? metric.match(/\b[245]G(?:\s+Core)?\b/i)?.[0] ?? "-";
  const nestedReferences = readArray(record, ["references", "metadataReferences", "details"]);
  const hasReferenceFields = [
    "description",
    "metadataName",
    "source",
    "sourceType",
    "field",
    "sourceField",
    "type",
    "dataType",
    "outputField",
    "remarks",
  ].some((key) => record[key] !== undefined);
  const references = nestedReferences
    ? nestedReferences.map((reference, index) =>
        normalizeReferenceRow(reference, `${fallbackId}-reference-${index + 1}`, metric)
      )
    : hasReferenceFields
      ? [normalizeReferenceRow(record, `${fallbackId}-reference-1`, metric)]
      : undefined;

  return {
    id: readText(record, ["id", "metadataId", "modelId"]) ?? fallbackId,
    identifier,
    metric,
    technology,
    ...(references && references.length > 0 ? { references } : {}),
  };
};

/**
 * Convert the paginated metadata response into the grouped view model used by
 * the overview. It also accepts an already-grouped payload for compatibility
 * with the existing presentational fallback.
 */
export function toMetadataPage(response: unknown): MetadataPageDto {
  const parsed = metadataPageDtoSchema.safeParse(response);
  if (!parsed.success) {
    throw new MetadataFailure("contract", "Metadata response has a malformed page envelope.", {
      cause: parsed.error,
    });
  }

  return parsed.data.data;
}

export function toMetadataGroups(content: readonly MetadataRecord[]): MetadataGroup[] {
  const groups = new Map<
    string,
    {
      id: string;
      name: string;
      categories: MetadataCategory[];
      categoryNames: Set<string>;
      rows: MutableMetadataRow[];
      rowsByKey: Map<string, MutableMetadataRow>;
    }
  >();

  const ensureGroup = (name: string) => {
    const normalizedName = name || "Metadata";
    const groupId = toSlug(normalizedName);
    const existing = groups.get(groupId);

    if (existing) {
      return existing;
    }

    const group = {
      id: groupId,
      name: normalizedName,
      categories: [],
      categoryNames: new Set<string>(),
      rows: [],
      rowsByKey: new Map<string, MutableMetadataRow>(),
    };
    groups.set(groupId, group);

    return group;
  };

  const addCategories = (group: ReturnType<typeof ensureGroup>, categoryNames: string[]) => {
    categoryNames.forEach((name) => {
      if (group.categoryNames.has(name)) {
        return;
      }

      group.categoryNames.add(name);
      group.categories.push({ id: `${group.id}-category-${toSlug(name)}`, name });
    });
  };

  const addRow = (
    group: ReturnType<typeof ensureGroup>,
    row: MutableMetadataRow,
    rowKey: string,
    categoryName?: string
  ) => {
    const existing = group.rowsByKey.get(rowKey);

    if (existing) {
      const existingReferences = existing.references ?? [];
      const nextReferences = row.references ?? [];
      const referencesById = new Map(
        existingReferences.map((reference) => [reference.id, reference])
      );

      nextReferences.forEach((reference) => referencesById.set(reference.id, reference));
      existing.references = Array.from(referencesById.values());
    } else {
      const canonicalRow = { ...row, id: `${group.id}--${toSlug(rowKey)}` };
      group.rowsByKey.set(rowKey, canonicalRow);
      group.rows.push(canonicalRow);
    }

    const categoryToAdd = categoryName ?? (group.categories.length === 0 ? row.metric : undefined);

    if (categoryToAdd) {
      addCategories(group, [categoryToAdd]);
    }
  };

  content.forEach((item, index) => {
    const embeddedRows = readArray(item, ["rows"]);
    const embeddedCategories = normalizeCategories(item.categories);
    const embeddedGroupName = readText(item, [
      "name",
      "groupName",
      "metadataGroup",
      "group",
      "categoryName",
      "category",
      "domain",
      "type",
    ]);

    if (embeddedRows || embeddedCategories.length > 0) {
      const group = ensureGroup(embeddedGroupName ?? "Metadata");
      addCategories(group, embeddedCategories);

      embeddedRows?.forEach((row, rowIndex) => {
        const normalizedRow = normalizeMainRow(
          row,
          `${group.id}-row-${rowIndex + 1}`,
          embeddedGroupName ?? "Metadata"
        );
        const rowKey = normalizedRow.identifier || normalizedRow.metric;

        addRow(group, normalizedRow, rowKey);
      });

      return;
    }

    const groupName = readText(item, [
      "groupName",
      "metadataGroup",
      "group",
      "categoryName",
      "category",
      "domain",
      "type",
    ]);
    const group = ensureGroup(groupName ?? "Metadata");
    const normalizedRow = normalizeMainRow(item, `${group.id}-row-${index + 1}`);
    const rowKey =
      readTextWithMetadata(item, ["identifier", "metadataKey", "key", "code", "model", "metric"]) ??
      (normalizedRow.identifier || normalizedRow.metric);

    addRow(
      group,
      normalizedRow,
      rowKey,
      readText(item, ["categoryName", "category", "outputField"]) ??
        (groupName ? undefined : normalizedRow.metric)
    );
  });

  return Array.from(groups.values()).map((group) => ({
    id: group.id,
    name: group.name,
    categories: group.categories,
    rows: group.rows,
  }));
}
