import { useQuery } from "@tanstack/react-query";

import type {
  DashboardPeriodicQuery,
  DashboardRepository,
} from "../../domain/repositories/dashboard.repository";
import { createDashboardQueries } from "./dashboard.queries";

export function createDashboardHooks(repository: DashboardRepository) {
  const queries = createDashboardQueries(repository);

  return {
    useDashboardFetcher({ enabled }: { enabled?: boolean } = {}) {
      return useQuery({
        ...queries.daily(),
        enabled,
      });
    },
    usePeriodicBreachSlaFetcher({
      enabled,
      query,
    }: {
      enabled?: boolean;
      query: DashboardPeriodicQuery;
    }) {
      return useQuery({
        ...queries.periodic(query),
        enabled,
      });
    },
  };
}
