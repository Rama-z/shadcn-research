import type {
  CmZteRecord,
  Reference2GRecord,
  Reference4GRecord,
  Reference5GRecord,
} from "../domain/entities/reference-record";
import type { TFilterOptions, TFilters, TTableColumn } from "@/shared";

export const reference2GColumns: TTableColumn<Reference2GRecord>[] = [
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

export const reference4GColumns: TTableColumn<Reference4GRecord>[] = [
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

export const reference5GColumns: TTableColumn<Reference5GRecord>[] = [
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

export const cmZteColumns: TTableColumn<CmZteRecord>[] = [
  { key: "cellIdentity", label: "Cell Identity" },
  { key: "userLabel", label: "User Label" },
  { key: "updatedAt", label: "Last Update", format: "date" },
  { key: "gbtsSiteManager", label: "GBTS Site Manager" },
  { key: "gbssFunction", label: "GBSS Function" },
  { key: "ggsmCell", label: "GGSN Cell" },
];

export const reference2GFilterOptions = {
  siteId: { label: "Site ID", options: [] },
  lac: { label: "LAC", options: [] },
  ci: { label: "CI", options: [] },
  neid: { label: "NE ID", options: [] },
  vendor: { label: "Vendor", options: ["Ericsson", "Huawei", "ZTE"] },
} as const satisfies TFilterOptions;

export const emptyReference2GFilters: TFilters<typeof reference2GFilterOptions> = {
  siteId: [],
  lac: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const reference4GFilterOptions = {
  enodebId: { label: "ENodeB ID", options: [] },
  ci: { label: "CI", options: [] },
  neid: { label: "NE ID", options: [] },
  vendor: { label: "Vendor", options: ["Ericsson", "Huawei", "ZTE"] },
} as const satisfies TFilterOptions;

export const emptyReference4GFilters: TFilters<typeof reference4GFilterOptions> = {
  enodebId: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const reference5GFilterOptions = {
  gnodebId: { label: "GNodeB ID", options: [] },
  ci: { label: "CI", options: [] },
  neid: { label: "NE ID", options: [] },
  vendor: { label: "Vendor", options: ["Ericsson", "Huawei", "ZTE"] },
} as const satisfies TFilterOptions;

export const emptyReference5GFilters: TFilters<typeof reference5GFilterOptions> = {
  gnodebId: [],
  ci: [],
  neid: [],
  vendor: [],
};

export const cmZteFilterOptions = {
  cellIdentity: { label: "Cell Identity", options: [] },
  gbtsSiteManager: { label: "GBTS Site Manager", options: [] },
  gbssFunction: { label: "GBSS Function", options: [] },
  ggsmCell: { label: "GGSN Cell", options: [] },
} as const satisfies TFilterOptions;

export const emptyCmZteFilters: TFilters<typeof cmZteFilterOptions> = {
  cellIdentity: [],
  gbtsSiteManager: [],
  gbssFunction: [],
  ggsmCell: [],
};
