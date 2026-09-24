import type { TFilterOptions, TFilters, TTableColumn } from "@/shared";

import type {
  CompletenessRecord,
  TimelinessRecord,
  ValidityRecord,
} from "../domain/entities/data-quality-record";

export const dataQualityTabs = [
  {
    key: "completeness",
    label: "Completeness",
    tooltip: "Measures whether all expected data has been successfully received.",
  },
  {
    key: "timeliness",
    label: "Timeliness",
    tooltip: "Measures whether data is delivered within the expected time window.",
  },
  {
    key: "validity",
    label: "Validity",
    tooltip: "Measures whether data complies with predefined validation and business rules.",
  },
] as const;

export const completenessColumns: TTableColumn<CompletenessRecord>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  {
    key: "filename",
    label: "Filename",
    className: "w-[220px] max-w-[220px]",
    cellVariant: "truncatedText",
  },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "rule", label: "Rules" },
  { key: "count", label: "Count" },
  { key: "expectedCount", label: "Expected Count" },
  { key: "result", label: "Completeness(%)", cellVariant: "completionBar" },
];

export const timelinessColumns: TTableColumn<TimelinessRecord>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  {
    key: "filename",
    label: "Filename",
    className: "w-[220px] max-w-[220px]",
    cellVariant: "truncatedText",
  },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "createdTime", label: "Created Time", format: "date" },
  { key: "startTime", label: "Start Time", format: "date" },
  { key: "endTime", label: "End Time", format: "date" },
  { key: "processingTime", label: "Processing Time", format: "duration" },
  { key: "endToEndTime", label: "End-to-End Time", format: "duration" },
];

export const validityColumns: TTableColumn<ValidityRecord>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  {
    key: "filename",
    label: "Filename",
    className: "w-[220px] max-w-[220px]",
    cellVariant: "truncatedText",
  },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "count", label: "Count" },
  { key: "expectedCount", label: "Expected Count" },
  { key: "result", label: "Validity(%)", cellVariant: "completionBar" },
];

const commonFilters = {
  region: {
    label: "Region",
    options: [] as readonly string[],
    variant: "dropdown",
    multiple: true,
    showBadge: true,
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
    optionsValue: ["ERICSSON", "HUAWEI", "ZTE"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
    optionsValue: ["HOURLY", "QUARTERLY"],
  },
  neType: {
    label: "NE Type",
    options: ["PM RAN", "PM Core"],
    optionsValue: ["PM_RAN", "PM_CORE"],
  },
} as const satisfies TFilterOptions;

export const completenessFilterOptions = {
  ...commonFilters,
  rule: {
    label: "Rules",
    options: ["Events Formatted", "E2E Processing", "File Collection"],
    optionsValue: ["EVENTS_FORMATTED", "E2E_PROCESSING", "FILE_COLLECTION"],
  },
} as const satisfies TFilterOptions;

export const timelinessFilterOptions = {
  ...commonFilters,
} as const satisfies TFilterOptions;

export const validityFilterOptions = {
  ...commonFilters,
} as const satisfies TFilterOptions;

export const emptyCompletenessFilters: TFilters<typeof completenessFilterOptions> = {
  region: [],
  vendor: [],
  category: [],
  neType: [],
  rule: [],
};

export const emptyTimelinessFilters: TFilters<typeof timelinessFilterOptions> = {
  region: [],
  vendor: [],
  category: [],
  neType: [],
};

export const emptyValidityFilters: TFilters<typeof validityFilterOptions> = {
  region: [],
  vendor: [],
  category: [],
  neType: [],
};

export function withRegionOptions(
  filterOptions: TFilterOptions,
  regions: readonly string[],
  isLoading: boolean
): TFilterOptions {
  return {
    ...filterOptions,
    region: {
      ...filterOptions.region,
      options: regions,
      optionsValue: regions,
      isLoading,
    },
  };
}
