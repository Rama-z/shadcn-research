import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type {
  ActivityLogQuery,
  ActivityLogRepository,
} from "../../domain/repositories/activity-log.repository";

export const activityLogKeys = {
  all: ["activity-log"] as const,
  lists: () => [...activityLogKeys.all, "list"] as const,
  list: (query: ActivityLogQuery) => [...activityLogKeys.lists(), query] as const,
};

export function createActivityLogQueries(repository: ActivityLogRepository) {
  return {
    list: (query: ActivityLogQuery) =>
      queryOptions({
        queryKey: activityLogKeys.list(query),
        queryFn: () => repository.list(query),
        placeholderData: keepPreviousData,
      }),
  };
}
