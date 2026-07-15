// src/features/reference/reference.hooks.ts
import { useEffect, useMemo, useState } from "react";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  TCmZteFilterKey,
  TNetworkTab,
  TReferenceFilterKey,
  TReferenceNetwork,
} from "./reference.types";
import {
  cmZteQueryOptions,
  cmZteInfiniteFilterQueryOptions,
  ICamQueryOptions,
  referenceFilterQueryOptions,
  referenceInfiniteFilterQueryOptions,
  reference2GFilterQueryOptions,
  reference2GSiteIdFilterQueryOptions,
} from "./reference.query";
import { TTableQueryParams } from "@/shared";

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
  params?: TTableQueryParams;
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

export function useCmZteInfiniteFilterFetcher({
  enabled,
  key,
  search,
  size = 20,
}: {
  enabled?: boolean;
  key: TCmZteFilterKey;
  search: string;
  size?: number;
}) {
  return useInfiniteQuery({
    ...cmZteInfiniteFilterQueryOptions({ key, search, size }),
    enabled,
  });
}

export function useCmZteInfiniteFilterOptions({
  enabled,
  key,
  size = 20,
}: {
  enabled?: boolean;
  key: TCmZteFilterKey;
  size?: number;
}) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const query = useCmZteInfiniteFilterFetcher({
    enabled,
    key,
    search: debouncedSearch,
    size,
  });
  const options = useMemo(
    () => Array.from(new Set(query.data?.pages.flatMap((page) => page.data.content) ?? [])),
    [query.data]
  );

  return {
    ...query,
    options,
    search,
    setSearch,
  };
}

export function useReference2GFilterFetcher({ enabled }: { enabled?: boolean } = {}) {
  return useQuery({
    ...reference2GFilterQueryOptions(),
    enabled,
  });
}

export function useReferenceFilterFetcher<T extends TReferenceNetwork>({
  enabled,
  exclude,
  network,
}: {
  enabled?: boolean;
  exclude?: TReferenceFilterKey<T>[];
  network: T;
}) {
  return useQuery({
    ...referenceFilterQueryOptions({ exclude, network }),
    enabled,
  });
}

export function useReferenceInfiniteFilterFetcher<T extends TReferenceNetwork>({
  enabled,
  key,
  network,
  search,
  size = 20,
}: {
  enabled?: boolean;
  key: TReferenceFilterKey<T>;
  network: T;
  search: string;
  size?: number;
}) {
  return useInfiniteQuery({
    ...referenceInfiniteFilterQueryOptions({ key, network, search, size }),
    enabled,
  });
}

export function useReferenceInfiniteFilterOptions<T extends TReferenceNetwork>({
  enabled,
  key,
  network,
  size = 20,
}: {
  enabled?: boolean;
  key: TReferenceFilterKey<T>;
  network: T;
  size?: number;
}) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const query = useReferenceInfiniteFilterFetcher({
    enabled,
    key,
    network,
    search: debouncedSearch,
    size,
  });
  const options = useMemo(
    () => Array.from(new Set(query.data?.pages.flatMap((page) => page.data.content) ?? [])),
    [query.data]
  );

  return {
    ...query,
    options,
    search,
    setSearch,
  };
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
