// src/features/reference/reference.hooks.ts
import { useQuery } from "@tanstack/react-query";

import { TNetworkTab } from "./reference.types";
import { ICamQueryOptions } from "./reference.query";

/**
 * Hook to fetch 2G network count data.
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, isError, error } = use2GCount();
 * ```
 */
export function useICamFetcher({ enabled, type }: { enabled?: boolean; type: TNetworkTab }) {
  return useQuery({
    ...ICamQueryOptions(type),
    enabled,
  });
}
