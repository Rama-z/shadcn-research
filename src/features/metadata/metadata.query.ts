import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { TTableQueryParams } from "@/shared";

import { getMetadataData } from "./metadata.api";

export const metadataKeys = {
  all: ["metadata"] as const,
  list: (params?: TTableQueryParams) => [...metadataKeys.all, "list", params ?? {}] as const,
};

/**
 * The overview and detail page both need the catalogue to resolve metadata
 * ids. A larger first page keeps the existing grouped UI usable while the
 * endpoint remains paginated like the Reference API.
 */
export const DEFAULT_METADATA_QUERY_PARAMS: TTableQueryParams = {
  page: 0,
  size: 10,
  smartSearch: "",
  sortBy: "",
  sortDir: "",
};

export const metadataQueryOptions = (params?: TTableQueryParams) =>
  queryOptions({
    queryKey: metadataKeys.list(params),
    queryFn: () => getMetadataData(params),
    placeholderData: keepPreviousData,
  });
