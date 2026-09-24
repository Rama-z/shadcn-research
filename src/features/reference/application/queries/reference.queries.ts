import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { ReferenceNetwork } from "../../domain/entities/reference-record";
import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceListQuery,
  ReferenceNetworkPage,
  ReferenceRepository,
} from "../../domain/repositories/reference.repository";
import { ReferenceFailure } from "../errors/reference.failure";

export const referenceKeys = {
  all: ["reference"] as const,
  networkList: (network: ReferenceNetwork, query: ReferenceListQuery) =>
    [...referenceKeys.all, "network", network, query] as const,
  cmZteList: (query: ReferenceListQuery) => [...referenceKeys.all, "cm-zte", query] as const,
  networkFilter: <N extends ReferenceNetwork>(
    network: N,
    key: ReferenceFilterKey<N>,
    search: string
  ) => [...referenceKeys.all, "filter", network, key, search] as const,
  cmZteFilter: (key: CmZteFilterKey, search: string) =>
    [...referenceKeys.all, "filter", "cm-zte", key, search] as const,
};

export function createReferenceQueries(repository: ReferenceRepository) {
  return {
    networkList: <N extends ReferenceNetwork>(network: N, query: ReferenceListQuery) =>
      queryOptions({
        queryKey: referenceKeys.networkList(network, query),
        queryFn: () => repository.listNetwork(network, query),
        placeholderData: (previousData) => preserveSameNetworkData(previousData, network),
        retry: shouldRetryReferenceQuery,
      }),
    cmZteList: (query: ReferenceListQuery) =>
      queryOptions({
        queryKey: referenceKeys.cmZteList(query),
        queryFn: () => repository.listCmZte(query),
        placeholderData: keepPreviousData,
        retry: shouldRetryReferenceQuery,
      }),
    networkFilter: <N extends ReferenceNetwork>({
      key,
      network,
      search,
      size = 20,
    }: {
      key: ReferenceFilterKey<N>;
      network: N;
      search: string;
      size?: number;
    }) => ({
      queryKey: referenceKeys.networkFilter(network, key, search),
      queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
        repository.listNetworkFilter(network, key, {
          pageIndex: pageParam,
          pageSize: size,
          search,
        }),
      initialPageParam: 0,
      getNextPageParam: (lastPage: { pageIndex: number; totalPages: number }) => {
        const nextPage = lastPage.pageIndex + 1;
        return nextPage < lastPage.totalPages ? nextPage : undefined;
      },
      staleTime: 5 * 60 * 1000,
      placeholderData: keepPreviousData,
      retry: shouldRetryReferenceQuery,
    }),
    cmZteFilter: ({
      key,
      search,
      size = 20,
    }: {
      key: CmZteFilterKey;
      search: string;
      size?: number;
    }) => ({
      queryKey: referenceKeys.cmZteFilter(key, search),
      queryFn: ({ pageParam = 0 }: { pageParam?: number }) =>
        repository.listCmZteFilter(key, { pageIndex: pageParam, pageSize: size, search }),
      initialPageParam: 0,
      getNextPageParam: (lastPage: { pageIndex: number; totalPages: number }) => {
        const nextPage = lastPage.pageIndex + 1;
        return nextPage < lastPage.totalPages ? nextPage : undefined;
      },
      staleTime: 5 * 60 * 1000,
      placeholderData: keepPreviousData,
      retry: shouldRetryReferenceQuery,
    }),
  };
}

export function preserveSameNetworkData(
  previousData: ReferenceNetworkPage | undefined,
  nextNetwork: ReferenceNetwork
) {
  return previousData?.network === nextNetwork ? previousData : undefined;
}

export function shouldRetryReferenceQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof ReferenceFailure && error.kind === "transient";
}
