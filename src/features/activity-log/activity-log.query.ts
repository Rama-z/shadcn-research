import { queryOptions, keepPreviousData } from "@tanstack/react-query";
import type { TParams } from "@/shared";
import { getActivityLog } from "./activity-log.api";

const normalizeParams = (params?: TParams): TParams => {
  if (!params) return {};
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));
};

/**
 * Query key factory for the activity-log feature.
 */
export const activityLogKeys = {
  all: ["activity-log"] as const,
  list: (params?: TParams) => [...activityLogKeys.all, normalizeParams(params)] as const,
};

/**
 * Pre-configured query options for fetching activity log data.
 */
export const ActivityLogOptions = (params?: TParams) => {
  const normalizedParams = normalizeParams(params);

  return queryOptions({
    queryKey: activityLogKeys.list(normalizedParams),
    queryFn: () => getActivityLog(normalizedParams),
    placeholderData: keepPreviousData,
  });
};
