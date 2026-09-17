import { useQuery } from "@tanstack/react-query";
import { addDays } from "date-fns";
import { useState } from "react";

import { useTable, type TTableQueryParams } from "@/shared";

import type {
  ActivityLogQuery,
  ActivityLogSortDirection,
  ActivityLogSortField,
} from "../application/activity-log.gateway";
import { activityLogFilterOptions, emptyActivityLogFilters } from "./activity-log.constants";
import { activityLogQueries } from "./activity-log.queries";

const activityLogSortFields = new Set<ActivityLogSortField>(["username", "activity", "occurredAt"]);

export function toActivityLogQuery(params: TTableQueryParams): ActivityLogQuery {
  const sortField = activityLogSortFields.has(params.sortBy as ActivityLogSortField)
    ? (params.sortBy as ActivityLogSortField)
    : undefined;
  const sortDirection = params.sortDir.toLowerCase();
  const sort =
    sortField && (sortDirection === "asc" || sortDirection === "desc")
      ? { field: sortField, direction: sortDirection as ActivityLogSortDirection }
      : undefined;

  return {
    pageIndex: params.page,
    pageSize: params.size,
    ...(params.smartSearch ? { search: params.smartSearch } : {}),
    ...(sort ? { sort } : {}),
    ...(params.minTimestamp !== undefined ? { fromTimestamp: params.minTimestamp } : {}),
    ...(params.maxTimestamp !== undefined ? { toTimestamp: params.maxTimestamp } : {}),
  };
}

export function useActivityLogTable() {
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    from: addDays(new Date(), -7).getTime(),
    to: new Date().getTime(),
  }));

  const tableProps = useTable({
    filterOptions: activityLogFilterOptions,
    emptyFilter: emptyActivityLogFilters,
    dateRange,
  });
  const query = toActivityLogQuery(tableProps.queryParams);
  const {
    data = { entries: [], totalPages: 0, totalEntries: 0 },
    isFetching,
    refetch,
  } = useQuery(activityLogQueries.list(query));

  return {
    entries: data.entries,
    totalPages: data.totalPages,
    totalEntries: data.totalEntries,
    tableProps,
    dateRange,
    setDateRange,
    isFetching,
    refetch,
  };
}
