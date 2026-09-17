import type { TFilterOptions, TFilters, TTableColumn } from "@/shared";

import type { ActivityLogEntry } from "../domain/activity-log-entry";

export const activityLogFilterOptions = {} as const satisfies TFilterOptions;

export const emptyActivityLogFilters: TFilters<typeof activityLogFilterOptions> = {};

export const activityLogColumns: TTableColumn<ActivityLogEntry>[] = [
  { key: "username", label: "Username", sortable: true },
  { key: "activity", label: "Activity", sortable: true },
  {
    key: "occurredAt",
    label: "Date",
    sortable: true,
    render: (entry) => formatActivityDate(entry.occurredAt),
  },
];

export function formatActivityDate(value: Date | null): string {
  if (!value) return "-";

  const day = String(value.getDate()).padStart(2, "0");
  const month = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ][value.getMonth()];

  return `${day} ${month} ${value.getFullYear()}`;
}
