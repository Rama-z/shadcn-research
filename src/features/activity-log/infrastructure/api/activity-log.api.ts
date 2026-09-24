import type {
  ActivityLogQuery,
  ActivityLogSortField,
} from "../../domain/repositories/activity-log.repository";

const ACTIVITY_LOG_ENDPOINT = "/user/api/activities";

const backendSortFields: Record<ActivityLogSortField, string> = {
  username: "username",
  activity: "activityLog",
  occurredAt: "activityDate",
};

export interface ActivityLogHttpClient {
  get(url: string, config: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export interface ActivityLogApi {
  list(query: ActivityLogQuery): Promise<unknown>;
}

export function createActivityLogApi(httpClient: ActivityLogHttpClient): ActivityLogApi {
  return {
    async list(query) {
      const response = await httpClient.get(ACTIVITY_LOG_ENDPOINT, {
        params: toActivityLogApiParams(query),
      });
      return response.data;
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
