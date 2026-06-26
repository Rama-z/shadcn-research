// src/features/reference/reference.query.ts
import { queryOptions } from "@tanstack/react-query";
import { getCmZteData, getICamData } from "./reference.api";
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
