import { axiosInstance } from "@/lib/axios";

import type { ActivityLogQuery } from "./application/activity-log.gateway";
import { createActivityLogHttpGateway } from "./infrastructure/activity-log.http-gateway";

const activityLogGateway = createActivityLogHttpGateway(axiosInstance);

export const listActivityLogs = (query: ActivityLogQuery) => activityLogGateway.list(query);
