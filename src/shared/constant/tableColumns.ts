import {
  T2GData,
  T4GData,
  T5GData,
  TCmZteData,
  TCompletenessData,
  TTimelinessData,
  TValidityData,
} from "@/types";
import { TTableColumn } from "../types";

export const Reference2GNetworkColumns: TTableColumn<T2GData>[] = [
  { key: "date", label: "Date", format: "date" },
  { key: "vendor", label: "Vendor" },
  { key: "cellName", label: "Cell Name" },
  { key: "siteId", label: "Site ID" },
  { key: "siteName", label: "Site Name" },
  { key: "bscName", label: "BSC Name" },
  { key: "lac", label: "LAC" },
  { key: "ci", label: "CI" },
  { key: "neId", label: "NE ID" },
  { key: "cellNameAlias", label: "Cell Name Alias" },
  { key: "updatedAt", label: "Last Update", format: "date" },
  { key: "meid", label: "ME ID" },
];

export const Reference4GNetworkColumns: TTableColumn<T4GData>[] = [
  { key: "date", label: "Date", format: "date" },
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
  { key: "updatedAt", label: "Last Update", format: "date" },
];

export const Reference5GNetworkColumns: TTableColumn<T5GData>[] = [
  { key: "date", label: "Date", format: "date" },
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
  { key: "updatedAt", label: "Last Update", format: "date" },
];

export const ReferenceCmZteColumns: TTableColumn<TCmZteData>[] = [
  { key: "cellIdentity", label: "Cell Identity" },
  { key: "userLabel", label: "User Label" },
  { key: "updatedAt", label: "Last Update", format: "date" },
  { key: "gbtsSiteManager", label: "GBTS Site Manager" },
  { key: "gbssFunction", label: "GBSS Function" },
  { key: "ggsmCell", label: "GGSN Cell" },
];

export const DataQualityTimelinessColumn: TTableColumn<TTimelinessData>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  { key: "filename", label: "Filename" },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "startTime", label: "Start Time", format: "date" },
  { key: "endTime", label: "End Time", format: "date" },
  { key: "processingTime", label: "Processing Time", format: "duration" },
];

export const DataQualityValidityColumn: TTableColumn<TValidityData>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  { key: "filename", label: "Filename" },
  { key: "ipSource", label: "IP Address" },
  { key: "region", label: "Region" },
  { key: "vendor", label: "Vendor" },
  { key: "category", label: "Category" },
  { key: "neType", label: "NE Type" },
  { key: "count", label: "Count" },
  { key: "expectedCount", label: "Expected Count" },
  { key: "result", label: "Validity(%)", cellVariant: "completionBar" },
];

export const DataQualityCompletenessColumn: TTableColumn<TCompletenessData>[] = [
  { key: "timestamp", label: "Timestamp", format: "date" },
  { key: "filename", label: "Filename" },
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
