import React, { useState, useMemo } from "react";

import { Separator } from "@/components/ui/separator";
import { IntegratedCam } from "./IntegratedCam";
import { ConfigurationManagement } from "./ConfigurationManagement";
import { RangePickers } from "@/components/composite/range-picker";

// ─── Types ──────────────────────────────────────────
type TabKey = "integratedCam" | "configurationManagement";

// ─── Main component ─────────────────────────────────
export function ReferenceTable() {
  const [activeTab, setActiveTab] = useState<TabKey>("integratedCam");

  const tabs: { key: TabKey; label: string }[] = [
    { key: "integratedCam", label: "Integrated Cam" },
    { key: "configurationManagement", label: "Configuration Management" },
  ];

  // const [dateRange, setDateRange] = useState<{
  //   from: number;
  //   to: number;
  // }>(() => ({
  //   // from 1 days ago until now
  //   from: Date.now() - 1 * 24 * 60 * 60 * 1000,
  //   to: Date.now(),
  // }));

  const displayedDataQuality = useMemo(() => {
    switch (activeTab) {
      case "integratedCam":
        return <IntegratedCam />;

      case "configurationManagement":
        return <ConfigurationManagement />;

      default:
        return <></>;
    }
  }, [activeTab]);

  return (
    <div className="bg-card rounded-xl" id="data-quality-table">
      {/* ── Header: Title + Tabs + DatePicker ─────────── */}
      <div className="flex flex-col gap-4 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-general-foreground text-xl font-semibold">Reference</h2>
          {/* Tabs */}
          <div className="border-border bg-muted/40 inline-flex items-center rounded-lg border p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  // setCurrentPage(1);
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

          {/* Date time range picker */}
          <RangePickers
            enable={false}
            value={{
              from: new Date(),
              to: new Date(),
            }}
            onChange={(range) => {
              console.log(range);
            }}
            className="opacity-0"
          />
        </div>
      </div>

      <Separator className="mt-4" />

      {displayedDataQuality}
    </div>
  );
}
