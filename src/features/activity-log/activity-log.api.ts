import { axiosInstance } from "@/lib/axios";
import type { TParams } from "@/shared";
import type { TActivityLogResponse } from "./activity-log.types";

/**
 * Fetch paginated activity log entries.
 * GET /user/api/activities
 *
 * Param mapping (TTableQueryParams → API):
 *   page          → pageNumber
 *   size          → pageSize
 *   sortDir       → sortDirection
 *   sortBy        → sortBy
 *   minTimestamp  → startTimestamp
 *   maxTimestamp  → endTimestamp
 *   smartSearch   → smartSearch
 */
export async function getActivityLog(params?: TParams): Promise<TActivityLogResponse> {
  const {
    page,
    size,
    smartSearch,
    sortBy,
    sortDir,
    minTimestamp,
    maxTimestamp,
    ...rest
  } = (params ?? {}) as {
    page?: number;
    size?: number;
    smartSearch?: string;
    sortBy?: string;
    sortDir?: string;
    minTimestamp?: number;
    maxTimestamp?: number;
    [key: string]: unknown;
  };

  const mappedParams: Record<string, unknown> = {
    ...(smartSearch ? { smartSearch } : {}),
    ...(minTimestamp !== undefined ? { startTimestamp: minTimestamp } : {}),
    ...(maxTimestamp !== undefined ? { endTimestamp: maxTimestamp } : {}),
    ...(page !== undefined ? { pageNumber: page } : {}),
    ...(size !== undefined ? { pageSize: size } : {}),
    ...(sortDir ? { sortDirection: sortDir } : {}),
    ...(sortBy ? { sortBy } : {}),
    ...rest,
  };

  const response = await axiosInstance.get<TActivityLogResponse>(
    `/user/api/activities`,
    { params: mappedParams }
  );

  return response.data;
}
