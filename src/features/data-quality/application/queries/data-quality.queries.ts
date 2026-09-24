import { queryOptions } from "@tanstack/react-query";

import type {
  DataQualityListQuery,
  DataQualityPage,
  DataQualityRepository,
} from "../../domain/repositories/data-quality.repository";
import { DataQualityFailure } from "../errors/data-quality.failure";

export const dataQualityKeys = {
  all: ["data-quality"] as const,
  regions: () => [...dataQualityKeys.all, "regions"] as const,
  lists: () => [...dataQualityKeys.all, "list"] as const,
  list: (query: DataQualityListQuery) => [...dataQualityKeys.lists(), query] as const,
};

export function createDataQualityQueries(repository: DataQualityRepository) {
  return {
    list: (query: DataQualityListQuery) =>
      queryOptions({
        queryKey: dataQualityKeys.list(query),
        queryFn: () => repository.list(query),
        placeholderData: (previousData) => preserveSameKindData(previousData, query.kind),
        retry: shouldRetryDataQualityQuery,
      }),
    regions: () =>
      queryOptions({
        queryKey: dataQualityKeys.regions(),
        queryFn: () => repository.listRegions(),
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
