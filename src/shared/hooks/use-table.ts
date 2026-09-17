import { useCallback, useMemo, useState } from "react";
import type { TFilterOptions, TFilters } from "../types/filterTypes";
import type { TTableQueryParams } from "../types/global-types";

type TFilterKey<T> = keyof T;

type SortDir = "asc" | "desc" | null;

const mapFilterLabelToValue = (
  filterOptions: TFilterOptions,
  key: string,
  selectedLabels: string[]
) => {
  const option = filterOptions[key];

  return selectedLabels.map((label) => {
    const optionIndex = option?.options.indexOf(label);

    if (optionIndex === undefined || optionIndex < 0) return label;

    return option?.optionsValue?.[optionIndex] ?? label;
  });
};

const useTable = ({
  emptyFilter,
  filterOptions,
  dateRange,
}: {
  dateRange?: {
    from: number;
    to: number;
  };
  filterOptions: TFilterOptions;
  emptyFilter: TFilters<TFilterOptions>;
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState<{ key: string; dir: SortDir }>({
    key: "",
    dir: null,
  });

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const handleSort = useCallback((key: string) => {
    setSort((prev) => {
      if (prev.key === key) {
        if (prev.dir === "asc") return { key, dir: "desc" };
        return { key: "", dir: null };
      }
      return { key, dir: "asc" };
    });
    setCurrentPage(1);
  }, []);

  // Filter
  const [draft, setDraft] = useState<TFilters<TFilterOptions>>(emptyFilter);
  const [tempDraft, setTempDraft] = useState<TFilters<TFilterOptions>>(emptyFilter);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [tableOptionsOpen, setTableOptionsOpen] = useState(false);

  // Sync state when emptyFilter changes (e.g. changing tabs).
  // Uses the "previous prop in state" pattern to avoid calling setState inside
  // a useEffect body, which triggers cascading renders.
  const [prevEmptyFilter, setPrevEmptyFilter] = useState(emptyFilter);
  if (emptyFilter !== prevEmptyFilter) {
    setPrevEmptyFilter(emptyFilter);
    setDraft(emptyFilter);
    setTempDraft(emptyFilter);
  }

  // When sheet opens: copy applied filters (draft) → working filters (tempDraft)
  // When sheet closes: just close, tempDraft changes are discarded
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setTempDraft(draft);
      }
      setFilterSheetOpen(nextOpen);
    },
    [draft]
  );

  // Update a working filter value only; changes are committed when Apply is clicked.
  const toggleValue = useCallback(
    (key: TFilterKey<TFilterOptions>, value: string) => {
      setTempDraft((prev) => {
        const current = prev[key];
        const variant = filterOptions[key]?.variant ?? "checkbox";
        const isMultiple = filterOptions[key]?.multiple ?? false;

        const next =
          variant === "checkbox" || isMultiple
            ? current.includes(value)
              ? current.filter((v) => v !== value)
              : [...current, value]
            : [value];

        return { ...prev, [key]: next };
      });
    },
    [filterOptions]
  );

  // Remove a filter from the applied badges (updates both draft and tempDraft)
  const removePartialFilter = useCallback((key: TFilterKey<TFilterOptions>) => {
    const reset = (prev: TFilters<TFilterOptions>) => ({ ...prev, [key]: [] });
    setDraft(reset);
    setTempDraft(reset);
  }, []);

  // Reset working filters inside the sheet (does NOT affect applied badges)
  const handleReset = useCallback(() => {
    setTempDraft(emptyFilter);
  }, [emptyFilter]);

  const resetTableState = useCallback(() => {
    setSearchQuery("");
    setCurrentPage(1);
    setRowsPerPage(10);
    setSort({ key: "", dir: null });
    setDraft(emptyFilter);
    setTempDraft(emptyFilter);
    setFilterSheetOpen(false);
    setTableOptionsOpen(false);
  }, [emptyFilter]);

  const resetSearchAndSort = useCallback(() => {
    setSearchQuery("");
    setCurrentPage(1);
    setSort({ key: "", dir: null });
  }, []);

  // Commit working filters → applied filters, close sheet
  const handleApply = useCallback(() => {
    setDraft(tempDraft);
    setFilterSheetOpen(false);
  }, [tempDraft]);

  const filterKeys = Object.keys(filterOptions) as TFilterKey<TFilterOptions>[];

  // ── Build query params from local state ──
  const queryParams = useMemo<TTableQueryParams>(() => {
    const params: TTableQueryParams = {
      page: currentPage - 1,
      size: rowsPerPage,
      smartSearch: "",
      sortDir: "",
      sortBy: "",
      minTimestamp: dateRange?.from,
      maxTimestamp: dateRange?.to,
    };

    if (searchQuery) {
      params.smartSearch = searchQuery;
    }

    if (sort.key && sort.dir) {
      params.sortBy = sort.key;
      params.sortDir = sort.dir.toUpperCase();
    }

    if (dateRange?.from) {
      params.minTimestamp = dateRange.from;
    }

    if (dateRange?.to) {
      params.maxTimestamp = dateRange.to;
    }

    // Append applied filters as comma-separated strings
    // e.g. { rule: ["A", "B"], vendor: ["HUAWEI"] } → { rule: "A,B", vendor: "HUAWEI" }
    if (draft) {
      Object.entries(draft).forEach(([key, values]) => {
        if (Array.isArray(values) && values.length > 0) {
          const filterValues = mapFilterLabelToValue(filterOptions, key, values);

          (params as Record<string, unknown>)[key] = filterValues.join(",");
        }
      });
    }

    return params;
  }, [dateRange, currentPage, rowsPerPage, searchQuery, sort, draft, filterOptions]);

  return {
    searchQuery,
    handleSearch,
    sort,
    handleSort,
    currentPage,
    rowsPerPage,
    setCurrentPage,
    setRowsPerPage,
    queryParams,
    draft,
    tempDraft,
    // dateRange,
    filterSheetOpen,
    tableOptionsOpen,
    toggleValue,
    removePartialFilter,
    handleReset,
    handleApply,
    resetTableState,
    resetSearchAndSort,
    filterKeys,
    setDraft,
    // setDateRange,
    setFilterSheetOpen,
    setTableOptionsOpen,
    handleOpenChange,
  };
};

export default useTable;
