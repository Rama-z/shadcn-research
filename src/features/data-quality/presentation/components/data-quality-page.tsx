import { Info } from "lucide-react";

import { Button, EstablishedTable } from "@/components";
import { RangePickers } from "@/components/composite/range-picker";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { DataQualityFailure } from "../../application/errors/data-quality.failure";
import {
  completenessColumns,
  dataQualityTabs,
  emptyCompletenessFilters,
  emptyTimelinessFilters,
  emptyValidityFilters,
  timelinessColumns,
  validityColumns,
} from "../data-quality.constants";
import { useDataQualityTable } from "../use-data-quality-table";

export default function DataQualityPage() {
  const state = useDataQualityTable();
  const result = state.listQuery.data;

  return (
    <div className="bg-card rounded-xl" id="data-quality-table">
      <div className="flex flex-col gap-4 px-6 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-general-foreground text-xl font-semibold">Data Quality</h2>
          <TooltipProvider>
            <div className="border-border bg-muted/40 inline-flex items-center rounded-lg border p-1">
              {dataQualityTabs.map((tab) => (
                <Tooltip key={tab.key}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => state.selectKind(tab.key)}
                      className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                        state.activeKind === tab.key
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                      <Info className="size-4" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tab.tooltip}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>

          <RangePickers
            value={{
              from: new Date(state.dateRange.from),
              to: new Date(state.dateRange.to),
            }}
            onChange={(range) =>
              state.setDateRange({
                from: range.from.getTime(),
                to: range.to.getTime(),
              })
            }
          />
        </div>
      </div>

      <Separator className="mt-4" />

      {state.listQuery.error ? (
        <QueryError
          message={dataQualityErrorMessage(state.listQuery.error)}
          onRetry={() => void state.listQuery.refetch()}
        />
      ) : null}

      {state.regionsQuery.error ? (
        <QueryError
          message="Region filter could not be loaded. The table remains available."
          onRetry={() => void state.regionsQuery.refetch()}
        />
      ) : null}

      {state.activeKind === "completeness" ? (
        <EstablishedTable
          {...state.table}
          columns={completenessColumns}
          data={result?.kind === "completeness" ? [...result.entries] : []}
          emptyFilter={emptyCompletenessFilters}
          filterOptions={state.filterOptions}
          isLoading={state.listQuery.isFetching}
          onRefresh={() => void state.listQuery.refetch()}
          isRefreshing={state.listQuery.isFetching}
          totalPages={result?.kind === "completeness" ? result.totalPages : 0}
          totalData={result?.kind === "completeness" ? result.totalEntries : 0}
        />
      ) : null}

      {state.activeKind === "timeliness" ? (
        <EstablishedTable
          {...state.table}
          columns={timelinessColumns}
          data={result?.kind === "timeliness" ? [...result.entries] : []}
          emptyFilter={emptyTimelinessFilters}
          filterOptions={state.filterOptions}
          isLoading={state.listQuery.isFetching}
          onRefresh={() => void state.listQuery.refetch()}
          isRefreshing={state.listQuery.isFetching}
          totalPages={result?.kind === "timeliness" ? result.totalPages : 0}
          totalData={result?.kind === "timeliness" ? result.totalEntries : 0}
        />
      ) : null}

      {state.activeKind === "validity" ? (
        <EstablishedTable
          {...state.table}
          columns={validityColumns}
          data={result?.kind === "validity" ? [...result.entries] : []}
          emptyFilter={emptyValidityFilters}
          filterOptions={state.filterOptions}
          isLoading={state.listQuery.isFetching}
          onRefresh={() => void state.listQuery.refetch()}
          isRefreshing={state.listQuery.isFetching}
          totalPages={result?.kind === "validity" ? result.totalPages : 0}
          totalData={result?.kind === "validity" ? result.totalEntries : 0}
        />
      ) : null}
    </div>
  );
}

function QueryError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="border-destructive/40 bg-destructive/5 mx-6 mt-4 flex items-center justify-between gap-4 rounded-md border p-3"
    >
      <p className="text-sm">{message}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

function dataQualityErrorMessage(error: Error) {
  if (!(error instanceof DataQualityFailure)) {
    return "Data Quality could not be loaded.";
  }

  switch (error.kind) {
    case "forbidden":
      return "You do not have permission to load Data Quality.";
    case "contract":
      return "Data Quality returned an invalid response.";
    case "transient":
      return "Data Quality is temporarily unavailable.";
  }
}
