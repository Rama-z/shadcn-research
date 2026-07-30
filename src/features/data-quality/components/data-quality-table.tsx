import { Info } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TCompletenessData, TTimelinessData, TValidityData } from "@/types";

import { useDataQualityHooks } from "../data-quality.hooks";
import { EstablishedTable } from "@/components";
import {
  DATA_COMPLETENESS_FILTER_OPTIONS,
  DATA_TIMELINESS_FILTER_OPTIONS,
  DATA_VALIDITY_FILTER_OPTIONS,
  DataQualityCompletenessColumn,
  DataQualityTimelinessColumn,
  DataQualityValidityColumn,
  EMPTY_DATA_COMPLETENESS_FILTERS,
  EMPTY_DATA_TIMELINESS_FILTERS,
  EMPTY_DATA_VALIDITY_FILTERS,
} from "@/shared";

import { RangePickers } from "@/components/composite/range-picker";

const tabTooltips = {
  completeness: "Measures whether all expected data has been successfully received.",
  timeliness: "Measures whether data is delivered within the expected time window.",
  validity: "Measures whether data complies with predefined validation and business rules.",
} as const;

// ─── Main component ─────────────────────────────────
export function DataQualityTable() {
  const {
    tabs,
    fullData,
    activeTab,
    dateRange,
    tableProps,
    setActiveTab,
    setDateRange,
    dataQualityData,
    isFetchingDataQuality,
    refetchDataQuality,
    region,
  } = useDataQualityHooks();

  const renderDataQuality = () => {
    switch (activeTab) {
      case "completeness":
        return (
          <EstablishedTable<TCompletenessData>
            {...tableProps}
            data={fullData as TCompletenessData[]}
            isLoading={isFetchingDataQuality}
            onRefresh={() => void refetchDataQuality()}
            isRefreshing={isFetchingDataQuality}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            columns={DataQualityCompletenessColumn}
            emptyFilter={EMPTY_DATA_COMPLETENESS_FILTERS}
            filterOptions={{
              ...DATA_COMPLETENESS_FILTER_OPTIONS,
              region: {
                label: "Region",
                options: region as string[],
                optionsValue: region as string[],
                variant: "dropdown",
                multiple: true,
                showBadge: true,
              },
            }}
          />
        );
      case "timeliness":
        return (
          <EstablishedTable<TTimelinessData>
            {...tableProps}
            data={fullData as TTimelinessData[]}
            isLoading={isFetchingDataQuality}
            onRefresh={() => void refetchDataQuality()}
            isRefreshing={isFetchingDataQuality}
            columns={DataQualityTimelinessColumn}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            emptyFilter={EMPTY_DATA_TIMELINESS_FILTERS}
            filterOptions={{
              ...DATA_TIMELINESS_FILTER_OPTIONS,
              region: {
                label: "Region",
                options: region as string[],
                optionsValue: region as string[],
                variant: "dropdown",
                multiple: true,
                showBadge: true,
              },
            }}
          />
        );
      case "validity":
        return (
          <EstablishedTable<TValidityData>
            {...tableProps}
            data={fullData as TValidityData[]}
            isLoading={isFetchingDataQuality}
            onRefresh={() => void refetchDataQuality()}
            isRefreshing={isFetchingDataQuality}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            columns={DataQualityValidityColumn}
            emptyFilter={EMPTY_DATA_VALIDITY_FILTERS}
            filterOptions={{
              ...DATA_VALIDITY_FILTER_OPTIONS,
              region: {
                label: "Region",
                options: region as string[],
                optionsValue: region as string[],
                variant: "dropdown",
                multiple: true,
                showBadge: true,
              },
            }}
          />
        );
      default:
        return (
          <EstablishedTable
            {...tableProps}
            data={[]}
            isLoading={isFetchingDataQuality}
            onRefresh={() => void refetchDataQuality()}
            isRefreshing={isFetchingDataQuality}
            totalPages={dataQualityData?.data?.totalPages as number}
            columns={DataQualityCompletenessColumn}
            totalData={dataQualityData?.data?.totalElements as number}
            emptyFilter={EMPTY_DATA_COMPLETENESS_FILTERS}
            filterOptions={{
              ...DATA_COMPLETENESS_FILTER_OPTIONS,
              region: {
                label: "Region",
                options: region as string[],
                optionsValue: region as string[],
                variant: "dropdown",
                multiple: true,
                showBadge: true,
              },
            }}
          />
        );
    }
  };

  return (
    <div className="bg-card rounded-xl" id="data-quality-table">
      {/* ── Header: Title + Tabs + DatePicker ─────────── */}
      <div className="flex flex-col gap-4 px-6 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-general-foreground text-xl font-semibold">Data Quality</h2>
          {/* Tabs */}
          <TooltipProvider>
            <div className="border-border bg-muted/40 inline-flex items-center rounded-lg border p-1">
              {tabs.map((tab) => (
                <Tooltip key={tab.key}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => {
                        if (activeTab === tab.key) return;

                        tableProps?.resetSearchAndSort();
                        setActiveTab(tab.key);
                      }}
                      className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                        activeTab === tab.key
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                      <Info className="size-4" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tabTooltips[tab.key]}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>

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
      </div>

      <Separator className="mt-4" />

      {renderDataQuality()}
    </div>
  );
}
