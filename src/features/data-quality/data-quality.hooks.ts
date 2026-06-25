// src/features/reference/reference.hooks.ts
import { useQuery } from "@tanstack/react-query";

import { TDataQualityTab } from "./data-quality.types";
import { DataQualityOptions } from "./data-quality.query";
import { TParams } from "@/shared";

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

export function useDataQualityFetcher<T extends TDataQualityTab>({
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
