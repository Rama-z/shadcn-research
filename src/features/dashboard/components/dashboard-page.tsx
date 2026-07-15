import { useMemo, useState } from "react";
import { RefreshCw, Info, Settings } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import DashboardCard from "./dashboard-card";
import bannerBg from "@/assets/banner-background.webp";
import completenessSvg from "@/assets/completeness.svg";
import timelinessSvg from "@/assets/timeliness.svg";
import validitySvg from "@/assets/validity.svg";
import { useThemeStore } from "@/store/theme-store";
import { useDashboardFetcher } from "../dashboard.hooks";
import SelectDropdown from "@/components/composite/select-dropdown";
import MultiSelectDropdown from "@/components/composite/drop-checkbox";
import { format } from "date-fns";

const CHART_SERIES = [
  { key: "completeness", label: "Completeness", color: "#3B82F6" },
  { key: "timeliness", label: "Timeliness", color: "#F59E0B" },
  { key: "validity", label: "Validity", color: "#10B981" },
] as const;

const normalizeDatasetLabel = (label: string) => label.trim().toLowerCase().replace(/\s+/g, "");

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active: boolean;
  payload: Array<{
    color: string;
    name: string;
    value: number;
  }>;
  label: string;
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 shadow-md">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center gap-3">
            <div className="h-8 w-[3px] rounded-[3px]" style={{ backgroundColor: entry.color }} />
            <div className="flex flex-col">
              <span className="text-xs leading-4 font-semibold text-[#0A0A0A]">{entry.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs leading-4 text-[#737373]">{label}</span>
                <span className="text-xs leading-4 font-semibold text-[#0A0A0A]">
                  {entry.value}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { theme } = useThemeStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [category, setCategory] = useState<string>("HOURLY");

  const { data, refetch, isFetching } = useDashboardFetcher({
    params: {
      category: [category],
    },
  });
  const handleRefresh = () => {
    refetch();
  };

  const cardCompleteness = data?.data?.dailySummary?.completeness?.percentage;
  const cardTimeliness = data?.data?.dailySummary?.timeliness?.percentage;
  const cardValidity = data?.data?.dailySummary?.validity?.percentage;

  const percentCompleteness = data?.data?.dailySummary?.completeness?.delta;
  const percentTimeliness = data?.data?.dailySummary?.timeliness?.delta;
  const percentValidity = data?.data?.dailySummary?.validity?.delta;

  const lastUpdatedData = useMemo(() => {
    const raw = data?.data?.lastUpdated;
    if (!raw) return "-";
    // Format: "23 April 2026, 20:30"
    return format(new Date(raw), "d MMMM yyyy, HH:mm");
  }, [data?.data?.lastUpdated]);

  const graphData = useMemo(() => {
    const groupedSummary = data?.data?.hourlyGroupedSummary;
    const datasetByKey = new Map(
      groupedSummary?.datasets?.map((dataset) => [
        normalizeDatasetLabel(dataset.label),
        dataset.value,
      ]) ?? [],
    );

    return groupedSummary?.labels?.map((time, index) => ({
      time,
      ...Object.fromEntries(
        CHART_SERIES.map(({ key }) => [key, datasetByKey.get(normalizeDatasetLabel(key))?.[index]]),
      ),
    }));
  }, [data?.data?.hourlyGroupedSummary]);

  const showlines =
    selected.length === 0 ? (
      <>
        {CHART_SERIES.map(({ key, label, color }) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            name={label}
            stroke={color}
            strokeWidth={2}
            dot={false}
          />
        ))}
      </>
    ) : (
      selected.map((item) => {
        const series = CHART_SERIES.find(({ key }) => key === item);
        if (!series) return null;

        return (
          <Line
            key={series.key}
            type="monotone"
            dataKey={series.key}
            name={series.label}
            stroke={series.color}
            strokeWidth={2}
            dot={false}
          />
        );
      })
    );

  const showLegend =
    selected.length === 0 ? (
      <>
        {CHART_SERIES.map(({ key, label, color }) => (
          <div className="flex items-center gap-2" key={key}>
            <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }}></div>
            <span className="text-sm text-slate-600">{label}</span>
          </div>
        ))}
      </>
    ) : (
      selected.map((item) => {
        const series = CHART_SERIES.find(({ key }) => key === item);
        if (!series) return null;

        return (
          <div className="flex items-center gap-2" key={series.key}>
            <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: series.color }}></div>
            <span className="text-sm text-slate-600">{series.label}</span>
          </div>
        );
      })
    );

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Banner */}
      <div
        className="relative flex w-full flex-col gap-6 overflow-hidden rounded-2xl bg-cover bg-center bg-no-repeat p-6 text-white shadow-lg"
        style={{
          backgroundImage: `url(${bannerBg})`,
          // Isolate this element to its own GPU layer so the heavy SVG
          // background is not repainted during sidebar collapse/expand.
          willChange: "transform",
          contain: "paint",
        }}
      >
        <div className="z-10 flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">👋 Welcome!</h1>
            {/* <p className="text-sm text-blue-100/80">Dummy description text</p> */}
          </div>
          <button
            onClick={handleRefresh}
            className="text-general-primary-foreground flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm backdrop-blur-xs transition-colors hover:bg-white/10"
          >
            <RefreshCw
              className={`h-4 w-4 transition-transform duration-700 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>Last Update on {lastUpdatedData}</span>
          </button>
        </div>

        {/* KPI Cards inside the banner */}
        <div className="z-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Completeness Breach SLA */}
          <DashboardCard
            title="Completeness Breach SLA"
            value={cardCompleteness ?? 0}
            percentage={percentCompleteness ?? 0}
            icon={completenessSvg}
            isLoading={isFetching}
          />

          {/* Timeliness Breach SLA */}
          <DashboardCard
            title="Timeliness Breach SLA"
            value={cardTimeliness ?? 0}
            percentage={percentTimeliness ?? 0}
            icon={timelinessSvg}
            isLoading={isFetching}
          />

          {/* Validity Breach SLA */}
          <DashboardCard
            title="Validity Breach SLA"
            value={cardValidity ?? 0}
            percentage={percentValidity ?? 0}
            icon={validitySvg}
            isLoading={isFetching}
          />
        </div>
      </div>

      {/* Data Quality Parameter Chart */}
      <div className="border-general bg-card-card flex w-full flex-col gap-6 rounded-2xl border p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-general-foreground text-base font-semibold">
              Data Quality Parameter
            </h2>
            <Info className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex items-center gap-2">
            <MultiSelectDropdown
              value={selected}
              onChange={setSelected}
              icons={<Settings className="h-4 w-4 text-slate-500" />}
              placeholder="Chart Options"
              options={[
                ...CHART_SERIES.map(({ label, key }) => ({ label, value: key })),
              ]}
            />
            <SelectDropdown
              value={category}
              onChange={setCategory}
              placeholder="Hourly"
              options={[
                { label: "Hourly", value: "HOURLY" },
                { label: "Quarterly", value: "QUARTERLY" },
              ]}
            />
          </div>
        </div>

        <div className="h-[300px] w-full">
          {isFetching ? (
            <Skeleton className="h-full w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width={`${100}%`} height={300}>
              <LineChart data={graphData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === "dark" ? "#E5E7EB" : "#1f2937"}
                />
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6B7280", fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6B7280", fontSize: 12 }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      label="asd"
                      active
                      payload={[
                        {
                          name: "completeness",
                          value: 90,
                          color: "white",
                        },
                        {
                          name: "timeliness",
                          value: 80,
                          color: "#F59E0B",
                        },
                        {
                          name: "validity",
                          value: 70,
                          color: "#10B981",
                        },
                      ]}
                    />
                  }
                />
                {showlines}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Legend */}
        <div className="mt-2 flex items-center gap-6">{showLegend}</div>
      </div>
    </div>
  );
}
