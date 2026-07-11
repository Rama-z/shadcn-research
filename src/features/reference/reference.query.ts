// src/features/reference/reference.query.ts
import { queryOptions } from "@tanstack/react-query";
import {
  getCmZteData,
  getICamData,
  getReference2GFilters,
  getReference2GSiteIdFilter,
} from "./reference.api";
import { TNetworkTab } from "./reference.types";
import { TParams, TTableQueryParams } from "@/shared";

/**
 * Query key factory for the reference feature.
 * Centralises all keys to avoid conflicts and simplify invalidation.
 */
export const referenceKeys = {
  all: ["reference"] as const,
  ICam: () => [...referenceKeys.all, "ICam"] as const,
  iCamList: (type: TNetworkTab, params?: TParams) =>
    [...referenceKeys.ICam(), type, params ?? {}] as const,
  cmZte: () => [...referenceKeys.all, "cmZte"] as const,
  cmZteList: (params?: TParams) => [...referenceKeys.cmZte(), params ?? {}] as const,
  filters: () => [...referenceKeys.all, "filters"] as const,
  twoGFilters: () => [...referenceKeys.filters(), "2G"] as const,
  twoGSiteIdFilter: (search: string) =>
    [...referenceKeys.twoGFilters(), "siteId", search] as const,
};

/**
 * Pre-configured query options for fetching 2G count data.
 * Can be used with `useQuery(twoGCountQueryOptions)` or passed to loaders.
 */

export const ICamQueryOptions = (type: TNetworkTab, params?: TParams) => {
  return queryOptions({
    queryKey: referenceKeys.iCamList(type, params),
    queryFn: () => getICamData(type, params),
  });
};

export const cmZteQueryOptions = (params: TTableQueryParams) => {
  return queryOptions({
    queryKey: referenceKeys.cmZteList(params),
    queryFn: () => getCmZteData(params),
  });
};

export const reference2GFilterQueryOptions = () => {
  return queryOptions({
    queryKey: referenceKeys.twoGFilters(),
    queryFn: () => getReference2GFilters(),
    staleTime: 5 * 60 * 1000,
  });
};

export const reference2GSiteIdFilterQueryOptions = (search: string) => {
  return {
    queryKey: referenceKeys.twoGSiteIdFilter(search),
    queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
      getReference2GSiteIdFilter({ page: pageParam, search, size: 20 }),
    initialPageParam: 0,
    getNextPageParam: (lastPage: Awaited<ReturnType<typeof getReference2GSiteIdFilter>>) => {
      const nextPage = lastPage.data.number + 1;

      return nextPage < lastPage.data.totalPages ? nextPage : undefined;
    },
    staleTime: 5 * 60 * 1000,
  };
};
