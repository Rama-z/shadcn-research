import { queryOptions } from "@tanstack/react-query";

import { DashboardFailure } from "../application/dashboard.failure";
import type { DashboardGateway, DashboardPeriodicQuery } from "../application/dashboard.gateway";
import { dashboardGateway } from "../composition";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  daily: () => [...dashboardKeys.all, "daily-breach-sla"] as const,
  periodic: (query: DashboardPeriodicQuery) =>
    [...dashboardKeys.all, "periodic-breach-sla", query] as const,
};

export function createDashboardQueries(gateway: DashboardGateway) {
  return {
    daily: () =>
      queryOptions({
        queryKey: dashboardKeys.daily(),
        queryFn: () => gateway.getDailySummary(),
        retry: shouldRetryDashboardQuery,
      }),
    periodic: (query: DashboardPeriodicQuery) =>
      queryOptions({
        queryKey: dashboardKeys.periodic(query),
        queryFn: () => gateway.getPeriodicSummary(query),
        retry: shouldRetryDashboardQuery,
      }),
  };
}

export function shouldRetryDashboardQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof DashboardFailure && error.kind === "transient";
}

export const dashboardQueries = createDashboardQueries(dashboardGateway);
