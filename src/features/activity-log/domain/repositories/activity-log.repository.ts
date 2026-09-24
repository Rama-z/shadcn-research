import type { ActivityLogEntry } from "../entities/activity-log-entry";

export type ActivityLogSortField = "username" | "activity" | "occurredAt";
export type ActivityLogSortDirection = "asc" | "desc";

export interface ActivityLogQuery {
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly search?: string;
  readonly sort?: {
    readonly field: ActivityLogSortField;
    readonly direction: ActivityLogSortDirection;
  };
  readonly fromTimestamp?: number;
  readonly toTimestamp?: number;
}

export interface ActivityLogPage {
  readonly entries: ActivityLogEntry[];
  readonly totalPages: number;
  readonly totalEntries: number;
}

export interface ActivityLogRepository {
  list(query: ActivityLogQuery): Promise<ActivityLogPage>;
}
