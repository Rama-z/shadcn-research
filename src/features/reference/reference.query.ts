// src/features/reference/reference.query.ts
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import {
  getCmZteData,
  getCmZteFilterPage,
  getICamData,
  getReference2GFilters,
  getReference2GSiteIdFilter,
  getReferenceFilterPage,
  getReferenceFilters,
} from "./reference.api";
import {
  TCmZteFilterKey,
  TNetworkTab,
  TReferenceFilterKey,
  TReferenceNetwork,
} from "./reference.types";
import { TReferenceFilterParams } from "./reference.types";
import { TTableQueryParams } from "@/shared";

/**
 * Query key factory for the reference feature.
 * Centralises all keys to avoid conflicts and simplify invalidation.
 */
export const referenceKeys = {
  all: ["reference"] as const,
  ICam: () => [...referenceKeys.all, "ICam"] as const,
  iCamList: (type: TNetworkTab, params?: TTableQueryParams) =>
    [...referenceKeys.ICam(), type, params ?? {}] as const,
  cmZte: () => [...referenceKeys.all, "cmZte"] as const,
  cmZteList: (params?: TTableQueryParams) => [...referenceKeys.cmZte(), params ?? {}] as const,
  cmZteFilter: (key: TCmZteFilterKey, search: string) =>
    [...referenceKeys.cmZte(), "filters", key, search] as const,
  filters: () => [...referenceKeys.all, "filters"] as const,
  filterList: <T extends TReferenceNetwork>(
    network: T,
    exclude?: TReferenceFilterKey<T>[],
    params?: TReferenceFilterParams
  ) => [...referenceKeys.filters(), network, exclude ?? [], params ?? {}] as const,
  infiniteFilter: <T extends TReferenceNetwork>(
    network: T,
    key: TReferenceFilterKey<T>,
    search: string
  ) => [...referenceKeys.filters(), network, key, search] as const,
  twoGFilters: () => [...referenceKeys.filters(), "2G"] as const,
  twoGSiteIdFilter: (search: string) => [...referenceKeys.twoGFilters(), "siteId", search] as const,
};

/**
 * Pre-configured query options for fetching 2G count data.
 * Can be used with `useQuery(twoGCountQueryOptions)` or passed to loaders.
 */

export const ICamQueryOptions = (type: TNetworkTab, params?: TTableQueryParams) => {
  return queryOptions({
    queryKey: referenceKeys.iCamList(type, params),
    queryFn: () => getICamData(type, params),
    placeholderData: keepPreviousData,
  });
};

export const cmZteQueryOptions = (params: TTableQueryParams) => {
  return queryOptions({
    queryKey: referenceKeys.cmZteList(params),
    queryFn: () => getCmZteData(params),
    placeholderData: keepPreviousData,
  });
};

export const cmZteInfiniteFilterQueryOptions = ({
  key,
  search,
  size = 20,
}: {
  key: TCmZteFilterKey;
  search: string;
  size?: number;
}) => {
  return {
    queryKey: referenceKeys.cmZteFilter(key, search),
    queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
      getCmZteFilterPage({ key, page: pageParam, search, size }),
    initialPageParam: 0,
    getNextPageParam: (lastPage: Awaited<ReturnType<typeof getCmZteFilterPage>>) => {
      const nextPage = lastPage.data.page + 1;

      return nextPage < lastPage.data.totalPages ? nextPage : undefined;
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  };
};

export const reference2GFilterQueryOptions = (params?: TReferenceFilterParams) => {
  return queryOptions({
    queryKey: referenceKeys.filterList("2g", undefined, params),
    queryFn: () => getReference2GFilters(params),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
};

export const referenceFilterQueryOptions = <T extends TReferenceNetwork>({
  exclude,
  network,
  params,
}: {
  exclude?: TReferenceFilterKey<T>[];
  network: T;
  params?: TReferenceFilterParams;
}) => {
  return queryOptions({
    queryKey: referenceKeys.filterList(network, exclude, params),
    queryFn: () => getReferenceFilters({ exclude, network, params }),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
};

export const referenceInfiniteFilterQueryOptions = <T extends TReferenceNetwork>({
  key,
  network,
  search,
  size = 20,
}: {
  key: TReferenceFilterKey<T>;
  network: T;
  search: string;
  size?: number;
}) => {
  return {
    queryKey: referenceKeys.infiniteFilter(network, key, search),
    queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
      getReferenceFilterPage({ key, network, page: pageParam, search, size }),
    initialPageParam: 0,
    getNextPageParam: (lastPage: Awaited<ReturnType<typeof getReferenceFilterPage<T>>>) => {
      const nextPage = lastPage.data.page + 1;

      return nextPage < lastPage.data.totalPages ? nextPage : undefined;
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  };
};

export const reference2GSiteIdFilterQueryOptions = (search: string) => {
  return {
    ...referenceInfiniteFilterQueryOptions({
      key: "siteId",
      network: "2g",
      search,
      size: 20,
    }),
    queryKey: referenceKeys.twoGSiteIdFilter(search),
    queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
      getReference2GSiteIdFilter({ page: pageParam, search, size: 20 }),
    placeholderData: keepPreviousData,
  };
};
