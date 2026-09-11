import { addDays } from "date-fns";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useTable, EMPTY_ACTIVITY_LOG_FILTERS, ACTIVITY_LOG_FILTER_OPTIONS, type TParams } from "@/shared";
import { ActivityLogOptions } from "./activity-log.query";

function useActivityLogFetcher(params?: TParams) {
  return useQuery({
    ...ActivityLogOptions(params),
  });
}

export function useActivityLogHooks() {
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    from: addDays(new Date(), -7).getTime(),
    to: new Date().getTime(),
  }));

  const { ...tableProps } = useTable({
    filterOptions: ACTIVITY_LOG_FILTER_OPTIONS,
    emptyFilter: EMPTY_ACTIVITY_LOG_FILTERS,
    dateRange,
  });

  const {
    data: activityLogData,
    isFetching: isFetchingActivityLog,
    refetch: refetchActivityLog,
  } = useActivityLogFetcher(tableProps.queryParams);

  const fullData = activityLogData?.data?.content ?? [];
  const totalPages = activityLogData?.data?.totalPages ?? 0;
  const totalData = activityLogData?.data?.totalElements ?? 0;

  return {
    fullData,
    totalPages,
    totalData,
    tableProps,
    dateRange,
    setDateRange,
    activityLogData,
    isFetchingActivityLog,
    refetchActivityLog,
  };
}
