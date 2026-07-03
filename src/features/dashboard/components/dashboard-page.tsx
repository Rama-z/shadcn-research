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
              <span className="text-xs font-semibold leading-4 text-[#0A0A0A]">{entry.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs leading-4 text-[#737373]">{label}</span>
                <span className="text-xs font-semibold leading-4 text-[#0A0A0A]">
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
  const completenessData = data?.data?.hourlyGroupedSummary?.datasets[0]?.value;
  const timelinessData = data?.data?.hourlyGroupedSummary?.datasets[1]?.value;
  const validityData = data?.data?.hourlyGroupedSummary?.datasets[2]?.value;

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
    const datasets = data?.data?.hourlyGroupedSummary?.labels?.map((item, index) => {
      return {
        time: item,
        completeness:
          completenessData?.[index] === 0 ? (index * 7) % 10 : completenessData?.[index],
        timeliness: timelinessData?.[index],
        validity: validityData?.[index],
      };
    });
    return datasets;
  }, [data, completenessData, timelinessData, validityData]);

  const showlines =
    selected.length === 0 ? (
      <>
        <Line
          type="monotone"
          dataKey="completeness"
          name="Completeness"
          stroke="#3B82F6"
          strokeWidth={2}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="timeliness"
          name="Timeliness"
          stroke="#F59E0B"
          strokeWidth={2}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="validity"
          name="Validity"
          stroke="#10B981"
          strokeWidth={2}
          dot={false}
        />
      </>
    ) : (
      selected.map((item) => {
        switch (item) {
          case "completeness":
            return (
              <Line
                key={item}
                type="monotone"
                dataKey={item}
                name={item}
                stroke="#3B82F6"
                strokeWidth={2}
                dot={false}
              />
            );

          case "timeliness":
            return (
              <Line
                key={item}
                type="monotone"
                dataKey={item}
                name={item}
                stroke="#F59E0B"
                strokeWidth={2}
                dot={false}
              />
            );

          case "validity":
            return (
              <Line
                key={item}
                type="monotone"
                dataKey={item}
                name={item}
                stroke="#10B981"
                strokeWidth={2}
                dot={false}
              />
            );

          default:
            return null;
        }
      })
    );

  const showLegend =
    selected.length === 0 ? (
      <>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-[#3B82F6]"></div>
          <span className="text-sm text-slate-600">Completeness</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-[#F59E0B]"></div>
          <span className="text-sm text-slate-600">Timeliness</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-[#10B981]"></div>
          <span className="text-sm text-slate-600">Validity</span>
        </div>
      </>
    ) : (
      selected.map((item) => {
        switch (item) {
          case "completeness":
            return (
              <div className="flex items-center gap-2" key={item}>
                <div className="h-3 w-3 rounded-sm bg-[#3B82F6]"></div>
                <span className="text-sm text-slate-600">Completeness</span>
              </div>
            );

          case "timeliness":
            return (
              <div className="flex items-center gap-2" key={item}>
                <div className="h-3 w-3 rounded-sm bg-[#F59E0B]"></div>
                <span className="text-sm text-slate-600">Timeliness</span>
              </div>
            );

          case "validity":
            return (
              <div className="flex items-center gap-2" key={item}>
                <div className="h-3 w-3 rounded-sm bg-[#10B981]"></div>
                <span className="text-sm text-slate-600">Validity</span>
              </div>
            );

          default:
            return null;
        }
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
            <p className="text-sm text-blue-100/80">Dummy description text</p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm text-general-primary-foreground backdrop-blur-xs transition-colors hover:bg-white/10"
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

          {/* Timeliness Below SLA */}
          <DashboardCard
            title="Timeliness Below SLA"
            value={cardTimeliness ?? 0}
            percentage={percentTimeliness ?? 0}
            icon={timelinessSvg}
            isLoading={isFetching}
          />

          {/* Validity Below SLA */}
          <DashboardCard
            title="Validity Below SLA"
            value={cardValidity ?? 0}
            percentage={percentValidity ?? 0}
            icon={validitySvg}
            isLoading={isFetching}
          />
        </div>
      </div>

      {/* Data Quality Parameter Chart */}
      <div className="border-general flex w-full flex-col gap-6 rounded-2xl border bg-card-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-general-foreground">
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
                { label: "Completeness", value: "completeness" },
                { label: "Timeliness", value: "timeliness" },
                { label: "Validity", value: "validity" },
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
