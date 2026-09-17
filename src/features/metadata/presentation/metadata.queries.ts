import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { MetadataFailure } from "../application/metadata.failure";
import type { MetadataCatalogQuery, MetadataGateway } from "../application/metadata.gateway";
import { metadataGateway } from "../composition";

export const metadataKeys = {
  all: ["metadata"] as const,
  catalog: (query: MetadataCatalogQuery) => [...metadataKeys.all, "catalog", query] as const,
};

export function createMetadataQueries(gateway: MetadataGateway) {
  return {
    catalog: (query: MetadataCatalogQuery) =>
      queryOptions({
        queryKey: metadataKeys.catalog(query),
        queryFn: () => gateway.listCatalog(query),
        placeholderData: keepPreviousData,
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof MetadataFailure && error.kind === "transient",
      }),
  };
}

export const metadataQueries = createMetadataQueries(metadataGateway);
