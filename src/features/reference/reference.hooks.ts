// src/features/reference/reference.hooks.ts
import { useQuery } from "@tanstack/react-query";

import { TNetworkTab } from "./reference.types";
import { cmZteQueryOptions, ICamQueryOptions } from "./reference.query";
import { TParams, TTableQueryParams } from "@/shared";

/**
 * Hook to fetch 2G network count data.
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, isError, error } = use2GCount();
 * ```
 */

export function useICamFetcher<T extends TNetworkTab>({
  enabled,
  type,
  params,
}: {
  enabled?: boolean;
  type: T;
  params?: TParams;
}) {
  return useQuery({
    ...ICamQueryOptions(type, params),
    enabled,
  });
}

export function useCmZteFetcher({
  enabled,
  params,
}: {
  enabled?: boolean;
  params?: TTableQueryParams;
}) {
  return useQuery({
    ...cmZteQueryOptions(params as TTableQueryParams),
    enabled,
  });
}
