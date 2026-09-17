import { axiosInstance } from "@/lib/axios";

import { createDashboardHttpGateway } from "./infrastructure/dashboard.http-gateway";

export const dashboardGateway = createDashboardHttpGateway(axiosInstance);
