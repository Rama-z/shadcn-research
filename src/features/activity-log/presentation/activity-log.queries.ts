import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { ActivityLogGateway, ActivityLogQuery } from "../application/activity-log.gateway";
import { listActivityLogs } from "../composition";

export const activityLogKeys = {
  all: ["activity-log"] as const,
  lists: () => [...activityLogKeys.all, "list"] as const,
  list: (query: ActivityLogQuery) => [...activityLogKeys.lists(), query] as const,
};

export function createActivityLogQueries(listActivityLogs: ActivityLogGateway["list"]) {
  return {
    list: (query: ActivityLogQuery) =>
      queryOptions({
        queryKey: activityLogKeys.list(query),
        queryFn: () => listActivityLogs(query),
        placeholderData: keepPreviousData,
      }),
  };
}

export const activityLogQueries = createActivityLogQueries(listActivityLogs);
