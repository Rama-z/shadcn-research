import { queryOptions } from "@tanstack/react-query";

import { getCdc } from "./cdc.api";
import type { TCdcParams } from "./cdc.types";

export const cdcKeys = {
  all: ["cdc"] as const,
  lists: () => [...cdcKeys.all, "list"] as const,
  list: (params?: TCdcParams) => [...cdcKeys.lists(), params] as const,
};

export function cdcQueryOptions(params?: TCdcParams) {
  return queryOptions({
    queryKey: cdcKeys.list(params),
    queryFn: () => getCdc(params),
  });
}
