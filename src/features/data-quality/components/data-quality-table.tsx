import React, { useState, useMemo } from "react";

import { Separator } from "@/components/ui/separator";
import { TCompletenessData, TTimelinessData, TValidityData } from "@/types";

import { useDataQualityFetcher } from "../data-quality.hooks";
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
import useTable from "@/shared/hooks/use-table";
import { RangePickers } from "@/components/composite/range-picker";

// ─── Types ──────────────────────────────────────────
type TabKey = "completeness" | "timeliness" | "validity";

// ─── Main component ─────────────────────────────────
export function DataQualityTable() {
  const [activeTab, setActiveTab] = useState<TabKey>("completeness");
  const filterOptions = useMemo(() => {
    switch (activeTab) {
      case "completeness":
        return DATA_COMPLETENESS_FILTER_OPTIONS;
      case "timeliness":
        return DATA_TIMELINESS_FILTER_OPTIONS;
      case "validity":
        return DATA_VALIDITY_FILTER_OPTIONS;
    }
  }, [activeTab]);

  const emptyFilter = useMemo(() => {
    switch (activeTab) {
      case "completeness":
        return EMPTY_DATA_COMPLETENESS_FILTERS;
      case "timeliness":
        return EMPTY_DATA_TIMELINESS_FILTERS;
      case "validity":
        return EMPTY_DATA_VALIDITY_FILTERS;
    }
  }, [activeTab]);

  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    // from 1 days ago until now
    from: Date.now() - 1 * 24 * 60 * 60 * 1000,
    to: Date.now(),
  }));

  const { ...tableProps } = useTable({
    filterOptions,
    emptyFilter,
    dateRange,
  });

  const { data: dataQualityData } = useDataQualityFetcher({
    type: activeTab,
    params: tableProps?.queryParams,
  });

  const fullData = dataQualityData?.data?.content;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "completeness", label: "Completeness" },
    { key: "timeliness", label: "Timeliness" },
    { key: "validity", label: "Validity" },
  ];

  const renderDataQuality = () => {
    switch (activeTab) {
      case "completeness":
        return (
          <EstablishedTable<TCompletenessData>
            {...tableProps}
            data={fullData as TCompletenessData[]}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            columns={DataQualityCompletenessColumn}
            emptyFilter={EMPTY_DATA_COMPLETENESS_FILTERS}
            filterOptions={DATA_COMPLETENESS_FILTER_OPTIONS}
          />
        );
      case "timeliness":
        return (
          <EstablishedTable<TTimelinessData>
            {...tableProps}
            data={fullData as TTimelinessData[]}
            columns={DataQualityTimelinessColumn}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            emptyFilter={EMPTY_DATA_TIMELINESS_FILTERS}
            filterOptions={DATA_TIMELINESS_FILTER_OPTIONS}
          />
        );
      case "validity":
        return (
          <EstablishedTable<TValidityData>
            {...tableProps}
            data={fullData as TValidityData[]}
            totalPages={dataQualityData?.data?.totalPages as number}
            totalData={dataQualityData?.data?.totalElements as number}
            columns={DataQualityValidityColumn}
            emptyFilter={EMPTY_DATA_VALIDITY_FILTERS}
            filterOptions={DATA_VALIDITY_FILTER_OPTIONS}
          />
        );
      default:
        return (
          <EstablishedTable
            {...tableProps}
            data={[]}
            totalPages={dataQualityData?.data?.totalPages as number}
            columns={DataQualityCompletenessColumn}
            totalData={dataQualityData?.data?.totalElements as number}
            emptyFilter={EMPTY_DATA_COMPLETENESS_FILTERS}
            filterOptions={DATA_COMPLETENESS_FILTER_OPTIONS}
          />
        );
    }
  };

  // const [status, setStatus] = useState("");

  return (
    <div className="rounded-xl bg-card" id="data-quality-table">
      {/* ── Header: Title + Tabs + DatePicker ─────────── */}
      <div className="flex flex-col gap-4 px-6 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-general-foreground">Data Quality</h2>
          {/* Tabs */}
          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  tableProps?.setCurrentPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                  activeTab === tab.key
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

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
