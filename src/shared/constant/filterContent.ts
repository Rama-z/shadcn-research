import { TFilterOptions, TFilters } from "@/shared";

export const METADATA_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_METADATA_FILTERS: TFilters<typeof METADATA_FILTER_OPTIONS> = {
  neName: [],
  neType: [],
  vendor: [],
  technology: [],
};

export const DATA_QUALITY_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  rules: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_QUALITY_FILTERS: TFilters<typeof DATA_QUALITY_FILTER_OPTIONS> = {
  neName: [],
  neType: [],
  rules: [],
  category: [],
  vendor: [],
  technology: [],
};

export const DATA_REFERENCE_2G_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  rules: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_2G_FILTERS: TFilters<typeof DATA_QUALITY_FILTER_OPTIONS> = {
  neName: [],
  neType: [],
  rules: [],
  category: [],
  vendor: [],
  technology: [],
};

export const DATA_REFERENCE_4G_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  rules: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_4G_FILTERS: TFilters<typeof DATA_QUALITY_FILTER_OPTIONS> = {
  neName: [],
  neType: [],
  rules: [],
  category: [],
  vendor: [],
  technology: [],
};

export const DATA_REFERENCE_5G_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  rules: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_5G_FILTERS: TFilters<typeof DATA_QUALITY_FILTER_OPTIONS> = {
  neName: [],
  neType: [],
  rules: [],
  category: [],
  vendor: [],
  technology: [],
};

export const DATA_CONFIGURATION_MANAGEMENT_FILTER_OPTIONS = {
  neName: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  neType: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  rules: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  category: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
  technology: {
    label: "Technology",
    options: ["2G", "4G", "5G"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_CONFIGURATION_MANAGEMENT_FILTERS: TFilters<
  typeof DATA_CONFIGURATION_MANAGEMENT_FILTER_OPTIONS
> = {
  neName: [],
  neType: [],
  rules: [],
  category: [],
  vendor: [],
  technology: [],
};

export const DATA_COMPLETENESS_FILTER_OPTIONS = {
  rule: {
    label: "Rules",
    options: ["FILE_COLLECTION", "EVENTS_FORMATTED", "E2E_PROCESSING"],
  },
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    variant: "dropdown",
  },
  vendor: {
    label: "Vendor",
    options: ["HUAWEI", "ZTE", "ERICSSON"],
  },
  category: {
    label: "Category",
    options: ["HOURLY", "QUARTERLY"],
  },
  neType: {
    label: "NE Type",
    options: ["PM_CORE", "PM_RAN"],
  },
  // slaBreached: {
  //   label: "SLA Breached",
  //   options: ["TRUE", "FALSE"],
  // },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_COMPLETENESS_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
  // slaBreached: [],
};

export const DATA_TIMELINESS_FILTER_OPTIONS = {
  rule: {
    label: "Rules",
    options: ["FILE_COLLECTION", "EVENTS_FORMATTED", "E2E_PROCESSING"],
  },
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    variant: "dropdown",
  },
  vendor: {
    label: "Vendor",
    options: ["HUAWEI", "ZTE", "ERICSSON"],
  },
  category: {
    label: "Category",
    options: ["HOURLY", "QUARTERLY"],
  },
  neType: {
    label: "NE Type",
    options: ["PM_CORE", "PM_RAN"],
  },
  // slaBreached: {
  //   label: "SLA Breached",
  //   options: ["TRUE", "FALSE"],
  // },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_TIMELINESS_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
  // slaBreached: [],
};

export const DATA_VALIDITY_FILTER_OPTIONS = {
  rule: {
    label: "Rules",
    options: ["FILE_COLLECTIONNN", "EVENTS_FORMATTED", "E2E_PROCESSING"],
  },
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    variant: "dropdown",
  },
  vendor: {
    label: "Vendor",
    options: ["HUAWEI", "ZTE", "ERICSSON"],
  },
  category: {
    label: "Category",
    options: ["HOURLY", "QUARTERLY"],
  },
  neType: {
    label: "NE Type",
    options: ["PM_CORE", "PM_RAN"],
  },
  // slaBreached: {
  //   label: "SLA Breached",
  //   options: ["TRUE", "FALSE"],
  // },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_VALIDITY_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
  // slaBreached: [],
};
