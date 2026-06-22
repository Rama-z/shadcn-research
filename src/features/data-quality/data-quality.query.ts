// src/features/reference/reference.query.ts
import { queryOptions } from "@tanstack/react-query";
import { getDataQuality } from "./data-quality.api";
import { TDataQualityTab, IDataQualityParams } from "./data-quality.types";

/**
 * Query key factory for the data-quality feature.
 * Centralises all keys to avoid conflicts and simplify invalidation.
 */
export const dataQualityKeys = {
  all: ["data-quality"] as const,
  ICam: () => [...dataQualityKeys.all, "ICam"] as const,
  list: (type: TDataQualityTab, params?: IDataQualityParams) =>
    [...dataQualityKeys.all, type, params ?? {}] as const,
};

/**
 * Pre-configured query options for fetching data quality data.
 * Params are included in the query key so React Query refetches when they change.
 */
export const DataQualityOptions = <T extends TDataQualityTab>(
  type: T,
  params?: IDataQualityParams
) => {
  return queryOptions({
    queryKey: dataQualityKeys.list(type, params),
    queryFn: () => getDataQuality(type, params),
  });
};
