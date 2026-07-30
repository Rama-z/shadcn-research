import { useQuery } from "@tanstack/react-query";

import { dashboardQueryOptions, periodicBreachSlaQueryOptions } from "./dashboard.query";
import type { TParams } from "@/shared";

export function useDashboardFetcher({ enabled }: { enabled?: boolean } = {}) {
  return useQuery({
    ...dashboardQueryOptions(),
    enabled,
  });
}

export function usePeriodicBreachSlaFetcher({
  enabled,
  params,
}: {
  enabled?: boolean;
  params?: TParams;
}) {
  return useQuery({
    ...periodicBreachSlaQueryOptions(params),
    enabled,
  });
}
