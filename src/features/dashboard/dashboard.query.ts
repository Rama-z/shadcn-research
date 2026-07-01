import type { TParams } from "@/shared";
import { queryOptions } from "@tanstack/react-query";
import { getDashboardData } from "./dashboard.api";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  dashboardList: (params?: TParams) => [...dashboardKeys.all, params ?? {}] as const,
};

export const dashboardQueryOptions = (params?: TParams) => {
  return queryOptions({
    queryKey: dashboardKeys.dashboardList(params),
    queryFn: () => getDashboardData(params),
  });
};
