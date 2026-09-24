import { axiosInstance } from "@/lib/axios";

import { createActivityLogHooks } from "./application/queries/activity-log.hooks";
import { createActivityLogApi } from "./infrastructure/api/activity-log.api";
import { ActivityLogHttpRepository } from "./infrastructure/repositories/activity-log-http.repository";

const activityLogApi = createActivityLogApi(axiosInstance);
const activityLogRepository = new ActivityLogHttpRepository(activityLogApi);

export const { useActivityLogList } = createActivityLogHooks(activityLogRepository);
