import { queryOptions } from "@tanstack/react-query";

import { getDashboardData, getPeriodicBreachSlaData } from "./dashboard.api";
import type { TDashboardQueryParams } from "./dashboard.types";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  dailyBreachSla: () => [...dashboardKeys.all, "daily-breach-sla"] as const,
  periodicBreachSla: (params?: TDashboardQueryParams) =>
    [...dashboardKeys.all, "periodic-breach-sla", params ?? {}] as const,
};

export const dashboardQueryOptions = () => {
  return queryOptions({
    queryKey: dashboardKeys.dailyBreachSla(),
    queryFn: getDashboardData,
  });
};

export const periodicBreachSlaQueryOptions = (params?: TDashboardQueryParams) => {
  return queryOptions({
    queryKey: dashboardKeys.periodicBreachSla(params),
    queryFn: () => getPeriodicBreachSlaData(params),
  });
};
