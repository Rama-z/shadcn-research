import { useQuery } from "@tanstack/react-query";

import { cdcQueryOptions } from "./cdc.query";
import type { TCdcParams } from "./cdc.types";

export function useCdc(params?: TCdcParams) {
  return useQuery(cdcQueryOptions(params));
}
