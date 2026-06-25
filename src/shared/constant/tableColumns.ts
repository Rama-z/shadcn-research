import {
  T2GData,
  T4GData,
  T5GData,
  TCmZteData,
  TCompletenessData,
  TTimelinessData,
  TValidityData,
} from "@/types";

export const Reference2GNetworkColumns: {
  key: keyof T2GData;
  label: string;
  className?: string;
}[] = [
  { key: "id", label: "ID" },
  { key: "date", label: "Date" },
  { key: "vendor", label: "Vendor" },
  { key: "cellName", label: "Cell Name" },
  { key: "siteId", label: "Site ID" },
  { key: "siteName", label: "Site Name" },
  { key: "bscName", label: "BSC Name" },
  { key: "lac", label: "LAC" },
  { key: "ci", label: "CI" },
  { key: "neId", label: "NE ID" },
  { key: "cellNameAlias", label: "Cell Name Alias" },
  { key: "updatedAt", label: "Last Update" },
  { key: "meid", label: "ME ID" },
];

export const Reference4GNetworkColumns: {
  key: keyof T4GData;
  label: string;
  className?: string;
}[] = [
  { key: "id", label: "ID" },
  { key: "date", label: "Date" },
  { key: "vendor", label: "Vendor" },
  { key: "cellName", label: "Cell Name" },
  { key: "siteId", label: "Site ID" },
  { key: "siteName", label: "Site Name" },
  { key: "enodebId", label: "ENodeb ID" },
  { key: "enodebName", label: "ENodeb Name" },
  { key: "tac", label: "TAC" },
  { key: "ci", label: "CI" },
  { key: "neId", label: "NE ID" },
  { key: "cellNameAlias", label: "Cell Name Alias" },
  { key: "updatedAt", label: "Last Update" },
];

export const Reference5GNetworkColumns: {
  key: keyof T5GData;
  label: string;
  className?: string;
}[] = [
  { key: "id", label: "ID" },
  { key: "date", label: "Date" },
  { key: "vendor", label: "Vendor" },
  { key: "cellName", label: "Cell Name" },
  { key: "siteId", label: "Site ID" },
  { key: "siteName", label: "Site Name" },
  { key: "gnodebId", label: "GNodeB ID" },
  { key: "gnodebName", label: "GNodeB Name" },
  { key: "tac", label: "TAC" },
  { key: "ci", label: "CI" },
  { key: "neId", label: "NE ID" },
  { key: "cellNameAlias", label: "Cell Name Alias" },
  { key: "updatedAt", label: "Last Update" },
];

export const ReferenceCmZteColumns: {
  key: keyof TCmZteData;
  label: string;
  className?: string;
}[] = [
  { key: "id", label: "ID" },
  { key: "cellIdentity", label: "Cell Identity" },
  { key: "userLabel", label: "User Label" },
  { key: "updatedAt", label: "Last Update" },
  { key: "gbtsSiteManager", label: "GBTS Site Manager" },
  { key: "gbssFunction", label: "GBSS Function" },
  { key: "ggsmCell", label: "GGSN Cell" },
];

export const DataQualityTimelinessColumn: {
  key: keyof TTimelinessData;
  label: string;
  className?: string;
  sortable?: boolean;
}[] = [
  { key: "id", label: "ID", sortable: false },
  { key: "timestamp", label: "Timestamp" },
  { key: "filename", label: "Filename" },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "startTime", label: "Start Time" },
  { key: "endTime", label: "End Time" },
  { key: "processingTime", label: "Processing Time" },
];

export const DataQualityValidityColumn: {
  key: keyof TValidityData;
  label: string;
  className?: string;
  sortable?: boolean;
}[] = [
  { key: "id", label: "ID", sortable: false },
  { key: "timestamp", label: "Timestamp" },
  { key: "filename", label: "Filename" },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "count", label: "Count" },
  { key: "expectedCount", label: "Expected Count" },
  { key: "result", label: "Result" },
];

export const DataQualityCompletenessColumn: {
  key: keyof TCompletenessData;
  label: string;
  className?: string;
  sortable?: boolean;
}[] = [
  { key: "id", label: "ID", sortable: false },
  { key: "timestamp", label: "Timestamp" },
  { key: "filename", label: "Filename" },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "count", label: "Count" },
  { key: "expectedCount", label: "Expected Count" },
  { key: "result", label: "Result" },
];
