import { TFilterOptions, TFilters } from "@/shared";
import { TTableColumn } from "@/shared/types/global-types";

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
  filterOptions: TFilterOptions;
  handleApply: () => void;
  handleOpenChange: (open: boolean) => void;
  handleReset: () => void;
  filterKeys: TFilterKey<TFilterOptions>[];
  draft: TFilters<TFilterOptions>;
  toggleValue: (key: TFilterKey<TFilterOptions>, value: string) => void;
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
  handleSort: (key: string) => void;
  sort?: { key: string; dir: "asc" | "desc" | null };
  searchQuery?: string;
  handleSearch?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  currentPage: number;
  rowsPerPage: number;
  setCurrentPage: (value: number) => void;
  setRowsPerPage: (value: number) => void;
  totalPages: number;
  totalData: number;
  draft: TFilters<TFilterOptions>;
  tempDraft: TFilters<TFilterOptions>;
  filterSheetOpen: boolean;
  tableOptionsOpen: boolean;
  toggleValue: (key: TFilterKey<TFilterOptions>, value: string) => void;
  removePartialFilter: (key: TFilterKey<TFilterOptions>) => void;
  handleReset: () => void;
  handleApply: () => void;
  filterKeys: TFilterKey<TFilterOptions>[];
  setDraft: (draft: TFilters<TFilterOptions>) => void;
  setFilterSheetOpen: (open: boolean) => void;
  setTableOptionsOpen: (open: boolean) => void;
  handleOpenChange: (open: boolean) => void;
};

export type TPaginationProps = {
  rowsPerPage: number;
  setRowsPerPage: (value: number) => void;
  setCurrentPage: (value: number) => void;
  currentPage: number;
  getPageNumbers: () => (number | "ellipsis")[];
  totalPages: number;
  totalData: number;
};

// -- Filter Sheet --

export type TFilterKey<T> = keyof T;
