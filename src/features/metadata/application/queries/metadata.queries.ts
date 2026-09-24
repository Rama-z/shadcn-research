import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type {
  MetadataCatalogQuery,
  MetadataRepository,
} from "../../domain/repositories/metadata.repository";
import { MetadataFailure } from "../errors/metadata.failure";

export const metadataKeys = {
  all: ["metadata"] as const,
  catalog: (query: MetadataCatalogQuery) => [...metadataKeys.all, "catalog", query] as const,
  detailSearch: (query: MetadataCatalogQuery) =>
    [...metadataKeys.all, "detail-search", query] as const,
  formOptions: () => [...metadataKeys.all, "form-options"] as const,
};

export function createMetadataQueries(repository: MetadataRepository) {
  return {
    catalog: (query: MetadataCatalogQuery) =>
      queryOptions({
        queryKey: metadataKeys.catalog(query),
        queryFn: () => repository.listCatalog(query),
        placeholderData: keepPreviousData,
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof MetadataFailure && error.kind === "transient",
      }),
    detailSearch: (query: MetadataCatalogQuery) =>
      queryOptions({
        queryKey: metadataKeys.detailSearch(query),
        queryFn: () => repository.listCatalog(query),
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof MetadataFailure && error.kind === "transient",
      }),
    formOptions: () =>
      queryOptions({
        queryKey: metadataKeys.formOptions(),
        queryFn: () => repository.getFormOptions(),
        staleTime: 5 * 60 * 1000,
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof MetadataFailure && error.kind === "transient",
      }),
  };
}
