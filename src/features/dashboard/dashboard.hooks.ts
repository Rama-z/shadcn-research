import { useQuery } from "@tanstack/react-query";

import { dashboardQueryOptions } from "./dashboard.query";
import type { TParams } from "@/shared";

export function useDashboardFetcher({ enabled, params }: { enabled?: boolean; params?: TParams }) {
  return useQuery({
    ...dashboardQueryOptions(params),
    enabled,
  });
}
