// src/features/reference/reference.hooks.ts
import { startOfDay } from "date-fns";
import { useMemo, useState } from "react";

import { useQuery } from "@tanstack/react-query";

import { TDataQualityTab } from "./data-quality.types";
import { DataQualityOptions, DataRegionsOptions } from "./data-quality.query";

import {
  TParams,
  useTable,
  EMPTY_DATA_VALIDITY_FILTERS,
  DATA_VALIDITY_FILTER_OPTIONS,
  EMPTY_DATA_TIMELINESS_FILTERS,
  DATA_TIMELINESS_FILTER_OPTIONS,
  EMPTY_DATA_COMPLETENESS_FILTERS,
  DATA_COMPLETENESS_FILTER_OPTIONS,
} from "@/shared";

/**
 * Hook to fetch data quality data.
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, isError, error } = useDataQualityFetcher({
 *   type: "completeness",
 *   params: { page: 1, size: 10, search: "ericsson" },
 * });
 * ```
 */

function useDataQualityFetcher<T extends TDataQualityTab>({
  enabled,
  type,
  params,
}: {
  enabled?: boolean;
  type: T;
  params?: TParams;
}) {
  return useQuery({
    ...DataQualityOptions(type, params),
    enabled,
  });
}

function useRegionFilter() {
  return useQuery({
    ...DataRegionsOptions(),
  });
}

export function useDataQualityHooks() {
  const [activeTab, setActiveTab] = useState<TDataQualityTab>("completeness");
  const filterOptions = useMemo(() => {
    switch (activeTab) {
      case "completeness":
        return DATA_COMPLETENESS_FILTER_OPTIONS;
      case "timeliness":
        return DATA_TIMELINESS_FILTER_OPTIONS;
      case "validity":
        return DATA_VALIDITY_FILTER_OPTIONS;
    }
  }, [activeTab]);

  const emptyFilter = useMemo(() => {
    switch (activeTab) {
      case "completeness":
        return EMPTY_DATA_COMPLETENESS_FILTERS;
      case "timeliness":
        return EMPTY_DATA_TIMELINESS_FILTERS;
      case "validity":
        return EMPTY_DATA_VALIDITY_FILTERS;
    }
  }, [activeTab]);

  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    // from today at 00.00 am until now at 23.59 pm
    from: startOfDay(new Date()).getTime(),
    to: Date.now(),
  }));

  const { ...tableProps } = useTable({
    filterOptions,
    emptyFilter,
    dateRange,
  });

  const {
    data: dataQualityData,
    isFetching: isFetchingDataQuality,
    refetch: refetchDataQuality,
  } = useDataQualityFetcher({
    type: activeTab,
    params: tableProps?.queryParams,
  });

  const { data: regionsData } = useRegionFilter();

  const fullData = dataQualityData?.data?.content;

  const tabs: { key: TDataQualityTab; label: string }[] = [
    { key: "completeness", label: "Completeness" },
    { key: "timeliness", label: "Timeliness" },
    { key: "validity", label: "Validity" },
  ];

  return {
    tabs,
    fullData,
    activeTab,
    dateRange,
    tableProps,
    setActiveTab,
    setDateRange,
    dataQualityData,
    isFetchingDataQuality,
    refetchDataQuality,
    region: regionsData?.data,
  };
}
