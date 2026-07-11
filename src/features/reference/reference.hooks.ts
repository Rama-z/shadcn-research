// src/features/reference/reference.hooks.ts
import { useEffect, useState } from "react";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { TNetworkTab } from "./reference.types";
import {
  cmZteQueryOptions,
  ICamQueryOptions,
  reference2GFilterQueryOptions,
  reference2GSiteIdFilterQueryOptions,
} from "./reference.query";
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

export function useReference2GFilterFetcher({ enabled }: { enabled?: boolean } = {}) {
  return useQuery({
    ...reference2GFilterQueryOptions(),
    enabled,
  });
}

export function useReference2GSiteIdFilterFetcher({
  enabled,
  search,
}: {
  enabled?: boolean;
  search: string;
}) {
  return useInfiniteQuery({
    ...reference2GSiteIdFilterQueryOptions(search),
    enabled,
  });
}

export function useDebouncedValue<T>(value: T, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);

    return () => window.clearTimeout(timeout);
  }, [delay, value]);

  return debouncedValue;
}
