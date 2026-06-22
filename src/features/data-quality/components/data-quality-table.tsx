import React, { useState, useMemo } from "react";

import { Separator } from "@/components/ui/separator";
import { TCompletenessData, TTimelinessData, TValidityData } from "@/types";
import { DateTimeRangePicker } from "@/components/ui/date-time-range-picker";

import { useDataQualityFetcher } from "../data-quality.hooks";
import type { IDataQualityParams } from "../data-quality.types";
import { EstablishedTable } from "@/components";
import {
  DataQualityCompletenessColumn,
  DataQualityTimelinessColumn,
  DataQualityValidityColumn,
} from "@/shared";

// ─── Types ──────────────────────────────────────────
type TabKey = "completeness" | "timeliness" | "validity";
type SortDir = "asc" | "desc" | null;

// ─── Main component ─────────────────────────────────
export function DataQualityTable() {
  const [activeTab, setActiveTab] = useState<TabKey>("completeness");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState<{ key: string; dir: SortDir }>({
    key: "",
    dir: null,
  });

  const [dateRange, setDateRange] = React.useState<any>({
    from: 1781667056000,
    to: 1781753456000,
  });

  // ── Build query params from local state ──
  const queryParams = useMemo<IDataQualityParams>(() => {
    const params: IDataQualityParams = {
      page: currentPage,
      size: rowsPerPage,
    };

    if (searchQuery) {
      params.search = searchQuery;
    }

    if (sort.key && sort.dir) {
      params.sort = sort.key;
      params.order = sort.dir;
    }

    if (dateRange.from) {
      params.minTimestamp = dateRange.from;
    }

    if (dateRange.to) {
      params.maxTimestamp = dateRange.to;
    }

    return params;
  }, [currentPage, rowsPerPage, searchQuery, sort, dateRange]);

  const { data: dataQualityData } = useDataQualityFetcher({
    type: activeTab,
    params: queryParams,
  });

  const fullData = dataQualityData?.data?.content;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "completeness", label: "Completeness" },
    { key: "timeliness", label: "Timeliness" },
    { key: "validity", label: "Validity" },
  ];

  const displayedDataQuality = useMemo(() => {
    switch (activeTab) {
      case "completeness":
        return (
          <EstablishedTable<TCompletenessData>
            data={fullData as TCompletenessData[]}
            columns={DataQualityCompletenessColumn}
            emptyFilter={{}}
            filterOptions={{}}
          />
        );
      case "timeliness":
        return (
          <EstablishedTable<TTimelinessData>
            data={fullData as TTimelinessData[]}
            columns={DataQualityTimelinessColumn}
            emptyFilter={{}}
            filterOptions={{}}
          />
        );
      case "validity":
        return (
          <EstablishedTable<TValidityData>
            data={fullData as TValidityData[]}
            columns={DataQualityValidityColumn}
            emptyFilter={{}}
            filterOptions={{}}
          />
        );
      default:
        return (
          <EstablishedTable
            data={[]}
            columns={DataQualityCompletenessColumn}
            emptyFilter={{}}
            filterOptions={{}}
          />
        );
    }
  }, [activeTab, fullData]);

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
                  setCurrentPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                  activeTab === tab.key
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Date time range picker */}
          <DateTimeRangePicker value={dateRange} onChange={setDateRange} />
        </div>
      </div>

      <Separator className="mt-4" />

      {displayedDataQuality}
    </div>
  );
}
