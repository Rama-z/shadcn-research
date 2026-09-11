import { TFilterOptions, TFilters } from "@/shared";

export const METADATA_FILTER_OPTIONS = {
  source: {
    label: "Source",
    options: ["All", "RAW File", "ICAM"],
    variant: "dropdown",
  },
  type: {
    label: "Type",
    options: ["All", "String", "Int"],
    variant: "dropdown",
  },
} as const satisfies TFilterOptions;

export const EMPTY_METADATA_FILTERS: TFilters<typeof METADATA_FILTER_OPTIONS> = {
  source: [],
  type: [],
};

export const CDC_CONNECTOR_FILTER_OPTIONS = {
  sourceConnectorName: {
    label: "Connector Source",
    options: [],
    variant: "dropdown",
    multiple: true,
    showBadge: true,
  },
  destinationConnectorName: {
    label: "Connector Destination",
    options: [],
    variant: "dropdown",
    multiple: true,
    showBadge: true,
  },
  status: {
    label: "Status",
    options: ["Running", "Paused", "Failed"],
    variant: "checkbox",
    multiple: true,
    showBadge: true,
  },
} as const satisfies TFilterOptions;

export const EMPTY_CDC_CONNECTOR_FILTERS: TFilters<typeof CDC_CONNECTOR_FILTER_OPTIONS> = {
  sourceConnectorName: [],
  destinationConnectorName: [],
  status: [],
};

// const DATA_QUALITY_FILTER_OPTIONS = {
//   neName: {
//     label: "NE Name",
//     options: ["SkyWave", "Next Wave", "Virelia"],
//   },
//   neType: {
//     label: "NE Type",
//     options: ["Core", "Non-Core"],
//   },
//   rules: {
//     label: "Rules",
//     options: ["Rules A", "Rules B", "Rules C"],
//   },
//   category: {
//     label: "Category",
//     options: ["Hourly", "Quarterly"],
//   },
//   vendor: {
//     label: "Vendor",
//     options: ["Ericsson", "Huawei", "ZTE"],
//   },
//   technology: {
//     label: "Technology",
//     options: ["2G", "4G", "5G"],
//   },
// } as const satisfies TFilterOptions;

export const DATA_REFERENCE_2G_FILTER_OPTIONS = {
  siteId: {
    label: "NE Name",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  lac: {
    label: "NE Type",
    options: ["Core", "Non-Core"],
  },
  ci: {
    label: "Rules",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  neid: {
    label: "Category",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_2G_FILTERS: TFilters<typeof DATA_REFERENCE_2G_FILTER_OPTIONS> = {
  siteId: [],
  lac: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const DATA_REFERENCE_4G_FILTER_OPTIONS = {
  enodebId: {
    label: "ENodeB ID",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  ci: {
    label: "CI",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  neid: {
    label: "NE ID",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_4G_FILTERS: TFilters<typeof DATA_REFERENCE_4G_FILTER_OPTIONS> = {
  enodebId: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const DATA_REFERENCE_5G_FILTER_OPTIONS = {
  gnodebId: {
    label: "GNodeB ID",
    options: ["SkyWave", "Next Wave", "Virelia"],
  },
  ci: {
    label: "CI",
    options: ["Rules A", "Rules B", "Rules C"],
  },
  neid: {
    label: "NE ID",
    options: ["Hourly", "Quarterly"],
  },
  vendor: {
    label: "Vendor",
    options: ["Ericsson", "Huawei", "ZTE"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_REFERENCE_5G_FILTERS: TFilters<typeof DATA_REFERENCE_5G_FILTER_OPTIONS> = {
  gnodebId: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const CONFIGURATION_MANAGEMENT_FILTER_OPTIONS = {
  cellIdentity: {
    label: "Cell Identity",
    options: [],
  },
  gbtsSiteManager: {
    label: "GBTS Site Manager",
    options: [],
  },
  gbssFunction: {
    label: "GBSS Function",
    options: [],
  },
  ggsmCell: {
    label: "GGSN Cell",
    options: [],
  },
} as const satisfies TFilterOptions;

export const EMPTY_CONFIGURATION_MANAGEMENT_FILTERS: TFilters<
  typeof CONFIGURATION_MANAGEMENT_FILTER_OPTIONS
> = {
  cellIdentity: [],
  gbtsSiteManager: [],
  gbssFunction: [],
  ggsmCell: [],
};

export const DATA_COMPLETENESS_FILTER_OPTIONS = {
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    optionsValue: ["sky_one", "next_wave", "virelia"],
    variant: "dropdown",
    multiple: true,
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
  rule: {
    label: "Rules",
    options: ["Events Formatted", "E2E Processing", "File Collection"],
    optionsValue: ["EVENTS_FORMATTED", "E2E_PROCESSING", "FILE_COLLECTION"],
  },
} as const satisfies TFilterOptions;

export const EMPTY_DATA_COMPLETENESS_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
};

export const DATA_TIMELINESS_FILTER_OPTIONS = {
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    variant: "dropdown",
    multiple: true,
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

export const EMPTY_DATA_TIMELINESS_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
};

export const DATA_VALIDITY_FILTER_OPTIONS = {
  region: {
    label: "Region",
    options: ["SkyWave", "Next Wave", "Virelia"],
    variant: "dropdown",
    multiple: true,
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

export const EMPTY_DATA_VALIDITY_FILTERS: TFilters<typeof DATA_COMPLETENESS_FILTER_OPTIONS> = {
  rule: [],
  category: [],
  vendor: [],
  neType: [],
  region: [],
};

export const ACTIVITY_LOG_FILTER_OPTIONS = {} as const satisfies TFilterOptions;

export const EMPTY_ACTIVITY_LOG_FILTERS: TFilters<typeof ACTIVITY_LOG_FILTER_OPTIONS> = {};
