import { useState, useCallback, useMemo } from "react";

import { IDataTable, TFilterKey } from "./types";
import { TFilterOptions, TFilters } from "@/shared";
import { useSidebarStore } from "@/store/sidebar-store";

interface DataQualityRow {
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

type SortDir = "asc" | "desc" | null;

const useEstablishedTable = ({ ...props }: any) => {
  const { isCollapsed } = useSidebarStore();

  // Local draft state so changes aren't applied until user clicks "Apply"
  const [draft, setDraft] = useState<TFilters<TFilterOptions>>(props.emptyFilter);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [tableOptionsOpen, setTableOptionsOpen] = useState(false);
  // const [filters, setFilters] = useState<TFilters<TFilterOptions>>();
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");

  const [sort, setSort] = useState<{ key: string; dir: SortDir }>({
    key: "",
    dir: null,
  });

  // Toggle sort
  const handleSort = (key: string) => {
    setSort((prev) => {
      if (prev.key === key) {
        if (prev.dir === "asc") return { key, dir: "desc" };
        if (prev.dir === "desc") return { key: "", dir: null };
        return { key, dir: "asc" };
      }
      return { key, dir: "asc" };
    });
  };

  // Sync draft when the sheet opens
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) setDraft(props.filters);
      setFilterSheetOpen(nextOpen);
      setDraft((prev) => prev);
    },
    [props]
  );

  // Toggle a single checkbox value
  const toggleValue = (key: TFilterKey, value: string) => {
    setDraft((prev) => {
      const current = prev[key];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [key]: next };
    });
  };

  const removePartialFilter = (key: TFilterKey) => {
    setDraft((prev) => {
      return {
        ...prev,
        [key]: [],
      };
    });
  };

  // Filter
  const handleReset = () => {
    setDraft(props.emptyFilter);
  };

  const handleApply = () => {
    setDraft(draft);
    setFilterSheetOpen(false);
  };

  // Filter + sort
  const processedData = useMemo(() => {
    let filtered = props.data as IDataTable[];

    if (searchQuery) {
      const q = searchQuery?.toLowerCase();
      filtered = filtered?.filter(
        (row) =>
          row.ipAddress?.toLowerCase()?.includes(q) ||
          row.region?.toLowerCase()?.includes(q) ||
          row.vendor?.toLowerCase()?.includes(q) ||
          row.totalFiles?.toString()?.includes(q)
      );
    }

    if (sort.key && sort.dir) {
      filtered = [...filtered].sort((a, b) => {
        const aVal = a[sort.key as keyof DataQualityRow];
        const bVal = b[sort.key as keyof DataQualityRow];

        if (typeof aVal === "number" && typeof bVal === "number") {
          return sort.dir === "asc" ? aVal - bVal : bVal - aVal;
        }
        return sort.dir === "asc"
          ? String(aVal).localeCompare(String(bVal))
          : String(bVal).localeCompare(String(aVal));
      });
    }

    return filtered;
  }, [searchQuery, sort, props?.data]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(processedData?.length / rowsPerPage));
  const pagedData = processedData?.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  // Page buttons
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("ellipsis");
      for (
        let i = Math.max(2, currentPage - 1);
        i <= Math.min(totalPages - 1, currentPage + 1);
        i++
      ) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push("ellipsis");
      pages.push(totalPages);
    }
    return pages;
  };

  const filterKeys = Object.keys(props.filterOptions) as TFilterKey[];

  // function removePartialFilter(key: string) {
  //   setDraft({
  //     ...draft,
  //     [key]: [],
  //   });
  // }

  return {
    draft,
    // filters,
    setDraft,
    // setFilters,
    filterKeys,
    toggleValue,
    handleReset,
    isCollapsed,
    handleApply,
    handleOpenChange,
    setFilterSheetOpen,
    filterSheetOpen,
    tableOptionsOpen,
    setTableOptionsOpen,
    rowsPerPage,
    setRowsPerPage,
    setCurrentPage,
    currentPage,
    getPageNumbers,
    totalPages,
    pagedData,
    handleSort,
    sort,
    setSort,
    setSearchQuery,
    searchQuery,
    removePartialFilter,
  };
};

export default useEstablishedTable;
