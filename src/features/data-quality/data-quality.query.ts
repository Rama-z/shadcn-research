// src/features/reference/reference.query.ts
import { queryOptions, keepPreviousData } from "@tanstack/react-query";
import { getDataQuality, getRegions } from "./data-quality.api";
import { TDataQualityTab } from "./data-quality.types";
import { TParams } from "@/shared";

const normalizeParams = (params?: TParams): TParams => {
  if (!params) return {};

  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));
};

/**
 * Query key factory for the data-quality feature.
 * Centralises all keys to avoid conflicts and simplify invalidation.
 */
export const dataQualityKeys = {
  all: ["data-quality"] as const,
  regions: () => [...dataQualityKeys.all, "regions"] as const,
  list: (type: TDataQualityTab, params?: TParams) =>
    [...dataQualityKeys.all, type, normalizeParams(params)] as const,
};

/**
 * Pre-configured query options for fetching data quality data.
 * Params are included in the query key so React Query refetches when they change.
 */
export const DataQualityOptions = <T extends TDataQualityTab>(type: T, params?: TParams) => {
  const normalizedParams = normalizeParams(params);

  return queryOptions({
    queryKey: dataQualityKeys.list(type, normalizedParams),
    queryFn: () => getDataQuality(type, normalizedParams),
    placeholderData: keepPreviousData,
  });
};

export const DataRegionsOptions = () => {
  return queryOptions({
    queryKey: dataQualityKeys.regions(),
    queryFn: () => getRegions(),
    staleTime: 5 * 60 * 1000,
  });
};
