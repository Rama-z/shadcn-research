import { queryOptions } from "@tanstack/react-query";

import { DashboardFailure } from "../dashboard.failure";
import type {
  DashboardPeriodicQuery,
  DashboardRepository,
} from "../../domain/repositories/dashboard.repository";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  daily: () => [...dashboardKeys.all, "daily-breach-sla"] as const,
  periodic: (query: DashboardPeriodicQuery) =>
    [...dashboardKeys.all, "periodic-breach-sla", query] as const,
};

export function createDashboardQueries(repository: DashboardRepository) {
  return {
    daily: () =>
      queryOptions({
        queryKey: dashboardKeys.daily(),
        queryFn: () => repository.getDailySummary(),
        retry: shouldRetryDashboardQuery,
      }),
    periodic: (query: DashboardPeriodicQuery) =>
      queryOptions({
        queryKey: dashboardKeys.periodic(query),
        queryFn: () => repository.getPeriodicSummary(query),
        retry: shouldRetryDashboardQuery,
      }),
  };
}

export function shouldRetryDashboardQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof DashboardFailure && error.kind === "transient";
}
