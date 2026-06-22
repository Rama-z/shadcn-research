// src/features/reference/reference.query.ts
import { queryOptions } from "@tanstack/react-query";
import { getICamData } from "./reference.api";
import { TNetworkTab } from "./reference.types";

/**
 * Query key factory for the reference feature.
 * Centralises all keys to avoid conflicts and simplify invalidation.
 */
export const referenceKeys = {
  all: ["reference"] as const,
  ICam: () => [...referenceKeys.all, "ICam"] as const,
};

/**
 * Pre-configured query options for fetching 2G count data.
 * Can be used with `useQuery(twoGCountQueryOptions)` or passed to loaders.
 */

// export const twoGCountQueryOptions = queryOptions({
//   queryKey: referenceKeys.twoGCount(),
//   queryFn: get2GCount,
// });

export const ICamQueryOptions = (type: TNetworkTab) => {
  console.log(type);
  return queryOptions({
    queryKey: referenceKeys.ICam(),
    queryFn: () => getICamData(type),
  });
};
