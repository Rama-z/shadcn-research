import type { TParams } from "@/shared";
import { queryOptions } from "@tanstack/react-query";
import { getDashboardData, getPeriodicBreachSlaData } from "./dashboard.api";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  dailyBreachSla: () => [...dashboardKeys.all, "daily-breach-sla"] as const,
  periodicBreachSla: (params?: TParams) =>
    [...dashboardKeys.all, "periodic-breach-sla", params ?? {}] as const,
};

export const dashboardQueryOptions = () => {
  return queryOptions({
    queryKey: dashboardKeys.dailyBreachSla(),
    queryFn: getDashboardData,
  });
};

export const periodicBreachSlaQueryOptions = (params?: TParams) => {
  return queryOptions({
    queryKey: dashboardKeys.periodicBreachSla(params),
    queryFn: () => getPeriodicBreachSlaData(params),
  });
};
