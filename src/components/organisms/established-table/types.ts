import { TFilterOptions, TFilters } from "@/shared";
import { METADATA_FILTER_OPTIONS } from "@/shared/constant/filterContent";
import { TTableColumn } from "@/shared/types/global-types";
// import { FILTER_OPTIONS } from "./components/FilterSheet";

// ─── Types ──────────────────────────────────────────
export type TSortDir = "asc" | "desc" | null;

export interface IDataQualityRow {
  id: number;
  date: string;
  ipAddress: string;
  region: string;
  vendor: string;
  neType: string;
  technology: string;
  rules: string;
  totalFiles: number;
  category: string;
  completion: number;
}

export interface IDataTable {
  id: number;
  date: string;
  ipAddress: string;
  region: string;
  vendor: string;
  neType: string;
  technology: string;
  rules: string;
  totalFiles: number;
  category: string;
  completion: number;
}

export interface IFilterSheetProps {
  open: boolean;
  // onOpenChange: (open: boolean) => void;
  filters: TFilters<TFilterOptions>;
  // onApply: (filters: TFilters<TFilterOptions>) => void;
  emptyFilter: TFilters<TFilterOptions>;
  filterOptions: TFilterOptions;
  handleApply: () => void;
  handleOpenChange: (open: boolean) => void;
  handleReset: () => void;
  filterKeys: TFilterKey[];
  draft: TFilters<TFilterOptions>;
  toggleValue: (key: TFilterKey, value: string) => void;
}

export interface ITableOptionsProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columns: TTableColumn<T>[];
  onApply: (columns: TTableColumn<T>[]) => void;
}

export type TEstablishedTableProps<D> = {
  columns: TTableColumn<D>[];
  emptyFilter: TFilters<TFilterOptions>;
  filterOptions: TFilterOptions;
  showTableOptions?: boolean;
  data: D[];
};

export type TPaginationProps = {
  rowsPerPage: number;
  setRowsPerPage: (value: number) => void;
  setCurrentPage: (value: number) => void;
  currentPage: number;
  getPageNumbers: () => (number | "ellipsis")[];
  pagedData: IDataQualityRow[];
  totalPages: number;
};

// -- Filter Sheet --

export type TFilterKey = keyof typeof METADATA_FILTER_OPTIONS;
