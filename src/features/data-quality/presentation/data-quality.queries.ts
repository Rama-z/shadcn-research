import { queryOptions } from "@tanstack/react-query";

import type {
  DataQualityGateway,
  DataQualityListQuery,
  DataQualityPage,
} from "../application/data-quality.gateway";
import { DataQualityFailure } from "../application/data-quality.failure";
import { dataQualityGateway } from "../composition";

export const dataQualityKeys = {
  all: ["data-quality"] as const,
  regions: () => [...dataQualityKeys.all, "regions"] as const,
  lists: () => [...dataQualityKeys.all, "list"] as const,
  list: (query: DataQualityListQuery) => [...dataQualityKeys.lists(), query] as const,
};

export function createDataQualityQueries(gateway: DataQualityGateway) {
  return {
    list: (query: DataQualityListQuery) =>
      queryOptions({
        queryKey: dataQualityKeys.list(query),
        queryFn: () => gateway.list(query),
        placeholderData: (previousData) => preserveSameKindData(previousData, query.kind),
        retry: shouldRetryDataQualityQuery,
      }),
    regions: () =>
      queryOptions({
        queryKey: dataQualityKeys.regions(),
        queryFn: () => gateway.listRegions(),
        staleTime: 5 * 60 * 1000,
        retry: shouldRetryDataQualityQuery,
      }),
  };
}

export function preserveSameKindData(
  previousData: DataQualityPage | undefined,
  nextKind: DataQualityListQuery["kind"]
) {
  return previousData?.kind === nextKind ? previousData : undefined;
}

export function shouldRetryDataQualityQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof DataQualityFailure && error.kind === "transient";
}

export const dataQualityQueries = createDataQualityQueries(dataQualityGateway);
