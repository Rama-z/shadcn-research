import { startOfDay } from "date-fns";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import type { TFilterOptions, TFilters, TTableQueryParams } from "@/shared";
import { useTable } from "@/shared";

import type {
  DataQualityFilterField,
  DataQualityListQuery,
  DataQualitySortField,
} from "../application/data-quality.gateway";
import type { DataQualityKind } from "../domain/data-quality-record";
import {
  completenessFilterOptions,
  emptyCompletenessFilters,
  emptyTimelinessFilters,
  emptyValidityFilters,
  timelinessFilterOptions,
  validityFilterOptions,
  withRegionOptions,
} from "./data-quality.constants";
import { dataQualityQueries } from "./data-quality.queries";

export function useDataQualityTable() {
  const [activeKind, setActiveKind] = useState<DataQualityKind>("completeness");
  const [dateRange, setDateRange] = useState(() => ({
    from: startOfDay(new Date()).getTime(),
    to: Date.now(),
  }));
  const regionsQuery = useQuery(dataQualityQueries.regions());

  const filterConfig = useMemo(
    () => getFilterConfig(activeKind, regionsQuery.data ?? [], regionsQuery.isFetching),
    [activeKind, regionsQuery.data, regionsQuery.isFetching]
  );
  const table = useTable({
    filterOptions: filterConfig.options,
    emptyFilter: filterConfig.empty,
    dateRange,
  });
  const query = toDataQualityListQuery(activeKind, table.queryParams);
  const listQuery = useQuery(dataQualityQueries.list(query));

  const selectKind = (kind: DataQualityKind) => {
    if (kind === activeKind) return;
    table.resetSearchAndSort();
    setActiveKind(kind);
  };

  return {
    activeKind,
    dateRange,
    filterOptions: filterConfig.options,
    listQuery,
    regionsQuery,
    selectKind,
    setDateRange,
    table,
  };
}

function getFilterConfig(
  kind: DataQualityKind,
  regions: readonly string[],
  isLoading: boolean
): { options: TFilterOptions; empty: TFilters<TFilterOptions> } {
  switch (kind) {
    case "completeness":
      return {
        options: withRegionOptions(completenessFilterOptions, regions, isLoading),
        empty: emptyCompletenessFilters,
      };
    case "timeliness":
      return {
        options: withRegionOptions(timelinessFilterOptions, regions, isLoading),
        empty: emptyTimelinessFilters,
      };
    case "validity":
      return {
        options: withRegionOptions(validityFilterOptions, regions, isLoading),
        empty: emptyValidityFilters,
      };
  }
}

export function toDataQualityListQuery(
  kind: DataQualityKind,
  params: TTableQueryParams & Partial<Record<DataQualityFilterField, string>>
): DataQualityListQuery {
  const values: Record<string, unknown> = { ...params };
  const sortField = readSortField(values.sortBy);
  const sortDirection = readSortDirection(values.sortDir);

  return {
    kind,
    pageIndex: params.page,
    pageSize: params.size,
    search: params.smartSearch,
    ...(sortField && sortDirection ? { sort: { field: sortField, direction: sortDirection } } : {}),
    ...(params.minTimestamp !== undefined ? { fromTimestamp: params.minTimestamp } : {}),
    ...(params.maxTimestamp !== undefined ? { toTimestamp: params.maxTimestamp } : {}),
    filters: Object.fromEntries(
      filterFields(kind)
        .map((field) => [field, readFilterValues(values[field])] as const)
        .filter((entry): entry is [DataQualityFilterField, string[]] => entry[1].length > 0)
    ),
  };
}

function filterFields(kind: DataQualityKind): readonly DataQualityFilterField[] {
  const common: readonly DataQualityFilterField[] = ["region", "vendor", "category", "neType"];
  return kind === "completeness" ? [...common, "rule"] : common;
}

function readFilterValues(value: unknown): string[] {
  return typeof value === "string" && value.length > 0 ? value.split(",") : [];
}

function readSortDirection(value: unknown): "asc" | "desc" | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.toLowerCase();
  return normalized === "asc" || normalized === "desc" ? normalized : undefined;
}

function readSortField(value: unknown): DataQualitySortField | undefined {
  if (typeof value !== "string") return undefined;
  switch (value) {
    case "timestamp":
    case "filename":
    case "ipSource":
    case "region":
    case "vendor":
    case "category":
    case "neType":
    case "rule":
    case "count":
    case "expectedCount":
    case "result":
    case "createdTime":
    case "startTime":
    case "endTime":
    case "processingTime":
    case "endToEndTime":
      return value;
    default:
      return undefined;
  }
}
