import type { TMetadataReference, TMetadataResponse } from "../metadata.types";

export interface MetadataCategory {
  id: string;
  name: string;
}

export interface MetadataReferenceRow {
  id: string;
  description: string;
  source: string;
  field: string;
  type: string;
  neName?: string | null;
  remarks?: string | null;
}

export interface MetadataRow {
  id: string;
  metric: string;
  identifier: string;
  technology: string;
  references?: MetadataReferenceRow[];
}

export interface MetadataGroup {
  id: string;
  name: string;
  categories: MetadataCategory[];
  rows: MetadataRow[];
}

const makeCategories = (groupId: string, names: string[]): MetadataCategory[] =>
  names.map((name, index) => ({
    id: `${groupId}-${index + 1}`,
    name,
  }));

type MetadataRowInput = readonly [metric: string, identifier: string, technology: string];

const makeRows = (groupId: string, rows: MetadataRowInput[]): MetadataRow[] =>
  rows.map(([metric, identifier, technology], index) => ({
    id: `${groupId}-row-${index + 1}`,
    identifier,
    metric,
    technology,
  }));

/**
 * Local fallback catalogue used by the presentational component tests. The
 * routed metadata page supplies API data through metadataGroupsFromResponse.
 */
export const METADATA_GROUPS: MetadataGroup[] = [
  {
    id: "pm-ran",
    name: "PM RAN",
    categories: makeCategories("pm-ran", [
      "Cell Availability",
      "Cell Configuration",
      "Radio Parameters",
      "RAN Inventory",
      "RAN Performance",
      "Site Configuration",
      "Transport Parameters",
      "4G Performance",
      "5G Performance",
    ]),
    rows: makeRows("pm-ran", [
      ["Huawei 4G", "huawei_4g", "4G"],
      ["Huawei 5G", "huawei_5g", "5G"],
      ["Ericsson 4G", "ericsson_4g", "4G"],
      ["Ericsson 5G", "ericsson_5g", "5G"],
      ["ZTE 4G", "zte_4g", "4G"],
      ["ZTE 5G", "zte_5g", "5G"],
      ["Nokia 4G", "nokia_4g", "4G"],
      ["Nokia 5G", "nokia_5g", "5G"],
      ["Samsung 4G", "samsung_4g", "4G"],
    ]),
  },
  {
    id: "pm-core",
    name: "PM CORE",
    categories: makeCategories("pm-core", [
      "Core Network Inventory",
      "AMF",
      "AUSF",
      "CHF",
      "HSS",
      "IMS",
      "MME",
      "NRF",
      "NSSF",
      "OCS",
      "PCF",
      "PCRF",
      "PGW",
      "SCP",
      "SGW",
      "SMF",
      "SMSC",
      "SPR",
      "UDM",
      "UDR",
      "UPF",
      "Subscriber Management",
      "Charging",
      "Signalling",
      "Core Performance",
      "Session Management",
      "System Health",
      "Virtual EPC",
      "Network Functions",
    ]),
    rows: makeRows("pm-core", [
      ["Core Network Inventory", "core_network_inventory", "Core"],
      ["AMF", "amf", "5G Core"],
      ["AUSF", "ausf", "5G Core"],
      ["CHF", "chf", "5G Core"],
      ["HSS", "hss", "4G Core"],
      ["IMS", "ims", "Core"],
      ["MME", "mme", "4G Core"],
      ["NRF", "nrf", "5G Core"],
      ["NSSF", "nssf", "5G Core"],
      ["OCS", "ocs", "Core"],
      ["PCF", "pcf", "5G Core"],
      ["PCRF", "pcrf", "4G Core"],
      ["PGW", "pgw", "4G Core"],
      ["SCP", "scp", "5G Core"],
    ]),
  },
  {
    id: "syslog-core",
    name: "Syslog Core",
    categories: makeCategories("syslog-core", [
      "Authentication Logs",
      "Network Events",
      "System Health",
    ]),
    rows: makeRows("syslog-core", [
      ["Authentication Logs", "authentication_logs", "Core"],
      ["Network Events", "network_events", "Core"],
      ["System Health", "system_health", "Core"],
      ["Application Events", "application_events", "Core"],
      ["Audit Logs", "audit_logs", "Core"],
      ["Connection Logs", "connection_logs", "Core"],
      ["Error Logs", "error_logs", "Core"],
      ["Message Queue", "message_queue", "Core"],
      ["Service Status", "service_status", "Core"],
      ["System Events", "system_events", "Core"],
      ["Traffic Logs", "traffic_logs", "Core"],
    ]),
  },
];

type MetadataRecord = Record<string, unknown>;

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

const getResponseContent = (response?: TMetadataResponse | null): TMetadataReference[] => {
  const data = response?.data;

  if (Array.isArray(data)) {
    return data.filter(isRecord) as TMetadataReference[];
  }

  if (isRecord(data) && Array.isArray(data.content)) {
    return data.content.filter(isRecord) as TMetadataReference[];
  }

  return [];
};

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
): MetadataReferenceRow => {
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
): MetadataRow => {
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
export function metadataGroupsFromResponse(response?: TMetadataResponse | null): MetadataGroup[] {
  const groups = new Map<
    string,
    {
      id: string;
      name: string;
      categories: MetadataCategory[];
      categoryNames: Set<string>;
      rows: MetadataRow[];
      rowsByKey: Map<string, MetadataRow>;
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
      rowsByKey: new Map<string, MetadataRow>(),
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
      group.categories.push({ id: `${group.id}-category-${group.categories.length + 1}`, name });
    });
  };

  const addRow = (
    group: ReturnType<typeof ensureGroup>,
    row: MetadataRow,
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
      group.rowsByKey.set(rowKey, row);
      group.rows.push(row);
    }

    const categoryToAdd = categoryName ?? (group.categories.length === 0 ? row.metric : undefined);

    if (categoryToAdd) {
      addCategories(group, [categoryToAdd]);
    }
  };

  getResponseContent(response).forEach((item, index) => {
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

export function findMetadataSelection(
  metadataId: string,
  groups: MetadataGroup[] = METADATA_GROUPS
) {
  for (const group of groups) {
    const row = group.rows.find((candidate) => candidate.id === metadataId);

    if (row) {
      return { group, row };
    }
  }

  return undefined;
}
