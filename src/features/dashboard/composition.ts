import { axiosInstance } from "@/lib/axios";

import { createDashboardHooks } from "./application/queries/dashboard.hooks";
import { createDashboardApi } from "./infrastructure/api/dashboard.api";
import { DashboardHttpRepository } from "./infrastructure/repositories/dashboard-http.repository";

const api = createDashboardApi(axiosInstance);
const repository = new DashboardHttpRepository(api);

export const { useDashboardFetcher, usePeriodicBreachSlaFetcher } =
  createDashboardHooks(repository);
