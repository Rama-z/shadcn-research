import { useMemo, useState, type PointerEvent, type WheelEvent } from "react";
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
import { useDashboardFetcher, usePeriodicBreachSlaFetcher } from "../dashboard.hooks";
import SelectDropdown from "@/components/composite/select-dropdown";
import MultiSelectDropdown from "@/components/composite/drop-checkbox";
import { RangePickers } from "@/components/composite/range-picker";
import { format, startOfDay } from "date-fns";

const CHART_SERIES = [
  { key: "completeness", label: "Completeness", color: "#3B82F6" },
  { key: "timeliness", label: "Timeliness", color: "#F59E0B" },
  { key: "validity", label: "Validity", color: "#10B981" },
] as const;

const MAX_CHART_RANGE_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_ZOOM_POINTS = 6;
const ZOOM_FACTOR = 0.75;
const X_AXIS_EDGE_PADDING = 24;

const DASHBOARD_RANGE_PRESETS = [
  {
    label: "Last 24 Hours",
    getRange: () => {
      const to = new Date();
      return { from: new Date(to.getTime() - 24 * 60 * 60 * 1000), to };
    },
  },
];

const normalizeDatasetLabel = (label: string) => label.trim().toLowerCase().replace(/\s+/g, "");

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    color: string;
    name: string;
    value: number;
  }>;
  label?: string;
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
  const [chartWidth, setChartWidth] = useState(0);
  const [visibleRange, setVisibleRange] = useState<{
    start: number;
    end: number;
    rangeKey: string;
  } | null>(null);
  const [dragState, setDragState] = useState<{
    pointerId: number;
    startX: number;
    start: number;
    pointCount: number;
    rangeKey: string;
  } | null>(null);
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    from: startOfDay(new Date()).getTime(),
    to: Date.now(),
  }));

  const dashboardParams = {
    category: [category],
    minTimestamp: dateRange.from,
    maxTimestamp: dateRange.to,
  };
  const { data, refetch, isFetching } = useDashboardFetcher();
  const {
    data: periodicBreachSlaData,
    refetch: refetchPeriodicBreachSla,
    isFetching: isPeriodicBreachSlaFetching,
  } = usePeriodicBreachSlaFetcher({
    params: dashboardParams,
  });
  const handleRefresh = () => {
    void Promise.all([refetch(), refetchPeriodicBreachSla()]);
  };
  const isRefreshing = isFetching || isPeriodicBreachSlaFetching;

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
    const groupedSummary = periodicBreachSlaData?.data;
    if (!groupedSummary) return [];

    const datasetByKey = new Map(
      groupedSummary.datasets.map((dataset) => [
        normalizeDatasetLabel(dataset.label),
        dataset.value,
      ]),
    );

    return groupedSummary.labels.map((timestamp, index) => {
      const date = new Date(timestamp);

      return {
        time: format(date, "dd MMM HH:mm"),
        dateKey: format(date, "yyyy-MM-dd"),
        dateLabel: format(date, "dd MMM"),
        ...Object.fromEntries(
          CHART_SERIES.map(({ key }) => [key, datasetByKey.get(normalizeDatasetLabel(key))?.[index]]),
        ),
      };
    });
  }, [periodicBreachSlaData?.data]);

  const rangeKey = `${dateRange.from}:${dateRange.to}`;
  const activeVisibleRange = useMemo(
    () =>
      visibleRange?.rangeKey === rangeKey
        ? visibleRange
        : { start: 0, end: Math.max(0, graphData.length - 1) },
    [graphData.length, rangeKey, visibleRange]
  );

  const visibleGraphData = useMemo(() => {
    const start = Math.max(0, Math.min(activeVisibleRange.start, graphData.length - 1));
    const end = Math.max(start, Math.min(activeVisibleRange.end, graphData.length - 1));
    return graphData.slice(start, end + 1);
  }, [activeVisibleRange, graphData]);

  const dailyDateLabelsByTime = useMemo(() => {
    const timesByDate = new Map<string, { label: string; times: string[] }>();

    visibleGraphData.forEach(({ dateKey, dateLabel, time }) => {
      const currentDate = timesByDate.get(dateKey);
      if (currentDate) {
        currentDate.times.push(time);
        return;
      }

      timesByDate.set(dateKey, { label: dateLabel, times: [time] });
    });

    const labelsByTime = new Map<string, string>();
    timesByDate.forEach(({ label, times }) => {
      const middleTime = times[Math.round((times.length - 1) / 2)];
      if (middleTime) labelsByTime.set(middleTime, label);
    });

    return labelsByTime;
  }, [visibleGraphData]);

  const xAxisTicks = useMemo(() => {
    if (!visibleGraphData.length) return [];

    const preferredHourlyStep =
      visibleGraphData.length > 72 ? 6 : visibleGraphData.length > 24 ? 3 : 1;
    const availableTickCount = Math.max(2, Math.floor((chartWidth || 1024) / 56));
    const responsiveHourlyStep = Math.ceil(
      (visibleGraphData.length - 1) / (availableTickCount - 1)
    );
    const hourlyStep = Math.max(preferredHourlyStep, responsiveHourlyStep);
    const prioritizedTickIndexes = new Set<number>([0, visibleGraphData.length - 1]);

    visibleGraphData.forEach(({ time }, index) => {
      if (dailyDateLabelsByTime.has(time)) prioritizedTickIndexes.add(index);
    });

    return visibleGraphData
      .filter((_, index) => {
        if (prioritizedTickIndexes.has(index)) return true;
        if (index % hourlyStep !== 0) return false;

        return Array.from(prioritizedTickIndexes).every(
          (prioritizedIndex) => Math.abs(prioritizedIndex - index) >= hourlyStep
        );
      })
      .map(({ time }) => time);
  }, [chartWidth, dailyDateLabelsByTime, visibleGraphData]);

  const handleChartWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (graphData.length <= MIN_ZOOM_POINTS) return;

    const currentRange = activeVisibleRange;
    const currentPointCount = currentRange.end - currentRange.start + 1;
    const nextPointCount =
      event.deltaY < 0
        ? Math.max(MIN_ZOOM_POINTS, Math.floor(currentPointCount * ZOOM_FACTOR))
        : Math.min(graphData.length, Math.ceil(currentPointCount / ZOOM_FACTOR));

    if (nextPointCount === currentPointCount) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const focusRatio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const focusIndex = currentRange.start + Math.round((currentPointCount - 1) * focusRatio);
    const nextStart = Math.max(
      0,
      Math.min(
        graphData.length - nextPointCount,
        Math.round(focusIndex - (nextPointCount - 1) * focusRatio)
      )
    );

    setVisibleRange({
      start: nextStart,
      end: nextStart + nextPointCount - 1,
      rangeKey,
    });
  };

  const isChartZoomed = visibleGraphData.length < graphData.length;
  const isDraggingChart = dragState?.rangeKey === rangeKey;

  const handleChartPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !isChartZoomed) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragState({
      pointerId: event.pointerId,
      startX: event.clientX,
      start: activeVisibleRange.start,
      pointCount: visibleGraphData.length,
      rangeKey,
    });
  };

  const handleChartPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      !dragState ||
      dragState.pointerId !== event.pointerId ||
      dragState.rangeKey !== rangeKey
    ) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;

    const pointOffset = Math.round(
      ((dragState.startX - event.clientX) / bounds.width) * dragState.pointCount
    );
    const nextStart = Math.max(
      0,
      Math.min(graphData.length - dragState.pointCount, dragState.start + pointOffset)
    );

    if (nextStart === activeVisibleRange.start) return;

    setVisibleRange({
      start: nextStart,
      end: nextStart + dragState.pointCount - 1,
      rangeKey,
    });
  };

  const handleChartPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragState?.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragState(null);
  };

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
              className={`h-4 w-4 transition-transform duration-700 ${isRefreshing ? "animate-spin" : ""}`}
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
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-general-foreground text-base font-semibold">
              Data Quality Parameter
            </h2>
            <Info className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3">
            <MultiSelectDropdown
              value={selected}
              onChange={setSelected}
              icons={<Settings className="h-4 w-4 text-slate-500" />}
              placeholder="Chart Option"
              className="h-10 w-[168px] shrink-0 justify-between rounded-lg px-3 text-sm font-medium"
              options={[
                ...CHART_SERIES.map(({ label, key }) => ({ label, value: key })),
              ]}
            />
            <SelectDropdown
              value={category}
              onChange={setCategory}
              placeholder="Hourly"
              className="h-10 w-[112px] shrink-0 rounded-lg px-3 text-sm font-medium"
              options={[
                { label: "Hourly", value: "HOURLY" },
                { label: "Quarterly", value: "QUARTERLY" },
              ]}
            />
            <div className="hidden h-10 w-px shrink-0 bg-border sm:block" />
            <RangePickers
              className="h-10 w-[272px] shrink-0 justify-start rounded-lg px-3 text-sm font-medium"
              maxDurationMs={MAX_CHART_RANGE_MS}
              maxDate={new Date()}
              additionalPresets={DASHBOARD_RANGE_PRESETS}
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

        <div
          className={`h-[300px] w-full select-none ${
            isDraggingChart ? "cursor-grabbing" : isChartZoomed ? "cursor-grab" : ""
          }`}
          onWheel={handleChartWheel}
          onPointerDown={handleChartPointerDown}
          onPointerMove={handleChartPointerMove}
          onPointerUp={handleChartPointerEnd}
          onPointerCancel={handleChartPointerEnd}
        >
          {isPeriodicBreachSlaFetching ? (
            <Skeleton className="h-full w-full rounded-xl" />
          ) : (
            <ResponsiveContainer
              width={`${100}%`}
              height={300}
              onResize={(width) => {
                setChartWidth((previousWidth) => (previousWidth === width ? previousWidth : width));
              }}
            >
              <LineChart data={visibleGraphData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === "dark" ? "#E5E7EB" : "#1f2937"}
                />
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  height={58}
                  padding={{
                    left: X_AXIS_EDGE_PADDING,
                    right: X_AXIS_EDGE_PADDING,
                  }}
                  ticks={xAxisTicks}
                  interval={0}
                  tick={({ x, y, payload }) => {
                    const tickValue = String(payload.value);
                    const tickParts = tickValue.split(" ");
                    const time = tickParts[tickParts.length - 1];
                    const dateLabel = dailyDateLabelsByTime.get(tickValue);
                    const tickY = Number(y) + 12;

                    return (
                      <g transform={`translate(${x},${tickY})`}>
                        <text fill="#6B7280" fontSize={11} textAnchor="middle" y={0}>
                          {time}
                        </text>
                        {dateLabel && (
                          <text
                            fill="#6B7280"
                            fontSize={11}
                            fontWeight={500}
                            textAnchor="middle"
                            y={16}
                          >
                            {dateLabel}
                          </text>
                        )}
                      </g>
                    );
                  }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6B7280", fontSize: 12 }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip content={<CustomTooltip />} />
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
