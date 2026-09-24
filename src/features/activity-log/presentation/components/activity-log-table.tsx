import { EstablishedTable } from "@/components";
import { RangePickers } from "@/components/composite/range-picker";

import type { ActivityLogEntry } from "../../domain/entities/activity-log-entry";
import {
  activityLogColumns,
  activityLogFilterOptions,
  emptyActivityLogFilters,
} from "../activity-log.constants";
import { useActivityLogTable } from "../use-activity-log-table";

export function ActivityLogTable() {
  const {
    entries,
    totalPages,
    totalEntries,
    tableProps,
    dateRange,
    setDateRange,
    isFetching,
    refetch,
  } = useActivityLogTable();

  return (
    <div className="bg-card rounded-xl" id="activity-log-table">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-5 pb-0">
        <h2 className="text-general-foreground text-xl font-semibold">Activity Log</h2>

        <RangePickers
          value={{
            from: new Date(dateRange.from),
            to: new Date(dateRange.to),
          }}
          onChange={(range) => {
            setDateRange({
              from: range.from.getTime(),
              to: range.to.getTime(),
            });
          }}
        />
      </div>

      <div className="mt-4 border-t" />

      <EstablishedTable<ActivityLogEntry>
        {...tableProps}
        data={entries}
        isLoading={isFetching}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        totalPages={totalPages}
        totalData={totalEntries}
        columns={activityLogColumns}
        emptyFilter={emptyActivityLogFilters}
        filterOptions={activityLogFilterOptions}
      />
    </div>
  );
}
