import { useQuery } from "@tanstack/react-query";

import type { TTableQueryParams } from "@/shared";

import { metadataQueryOptions } from "./metadata.query";

export function useMetadataFetcher({
  enabled,
  params,
}: {
  enabled?: boolean;
  params?: TTableQueryParams;
} = {}) {
  return useQuery({
    ...metadataQueryOptions(params),
    enabled,
  });
}
