import { EstablishedTable } from "@/components";
import { RangePickers } from "@/components/composite/range-picker";
import {
  ActivityLogColumns,
  ACTIVITY_LOG_FILTER_OPTIONS,
  EMPTY_ACTIVITY_LOG_FILTERS,
} from "@/shared";
import type { TActivityLogEntry } from "../activity-log.types";
import { useActivityLogHooks } from "../activity-log.hooks";

export function ActivityLogTable() {
  const {
    fullData,
    totalPages,
    totalData,
    tableProps,
    dateRange,
    setDateRange,
    isFetchingActivityLog,
    refetchActivityLog,
  } = useActivityLogHooks();

  return (
    <div className="bg-card rounded-xl" id="activity-log-table">
      {/* ── Header: Title + DatePicker ─────────────────── */}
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

      <EstablishedTable<TActivityLogEntry>
        {...tableProps}
        data={fullData}
        isLoading={isFetchingActivityLog}
        onRefresh={() => void refetchActivityLog()}
        isRefreshing={isFetchingActivityLog}
        totalPages={totalPages}
        totalData={totalData}
        columns={ActivityLogColumns}
        emptyFilter={EMPTY_ACTIVITY_LOG_FILTERS}
        filterOptions={ACTIVITY_LOG_FILTER_OPTIONS}
      />
    </div>
  );
}
