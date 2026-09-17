import type {
  ActivityLogGateway,
  ActivityLogQuery,
  ActivityLogSortField,
} from "../application/activity-log.gateway";
import { toActivityLogPage } from "./activity-log.mapper";

const ACTIVITY_LOG_ENDPOINT = "/user/api/activities";

const backendSortFields: Record<ActivityLogSortField, string> = {
  username: "username",
  activity: "activityLog",
  occurredAt: "activityDate",
};

export interface ActivityLogHttpClient {
  get(url: string, config: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export function createActivityLogHttpGateway(
  httpClient: ActivityLogHttpClient
): ActivityLogGateway {
  return {
    async list(query) {
      const response = await httpClient.get(ACTIVITY_LOG_ENDPOINT, {
        params: toActivityLogApiParams(query),
      });

      return toActivityLogPage(response.data);
    },
  };
}

export function toActivityLogApiParams(query: ActivityLogQuery): Record<string, unknown> {
  return {
    pageNumber: query.pageIndex,
    pageSize: query.pageSize,
    ...(query.search ? { smartSearch: query.search } : {}),
    ...(query.sort
      ? {
          sortBy: backendSortFields[query.sort.field],
          sortDirection: query.sort.direction.toUpperCase(),
        }
      : {}),
    ...(query.fromTimestamp !== undefined ? { startTimestamp: query.fromTimestamp } : {}),
    ...(query.toTimestamp !== undefined ? { endTimestamp: query.toTimestamp } : {}),
  };
}
