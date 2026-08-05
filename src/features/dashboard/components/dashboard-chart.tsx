import { Info, Settings } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Skeleton } from "@/components/ui/skeleton";
import MultiSelectDropdown from "@/components/composite/drop-checkbox";
import { RangePickers } from "@/components/composite/range-picker";
import SelectDropdown from "@/components/composite/select-dropdown";

import {
  DASHBOARD_CATEGORY_OPTIONS,
  DASHBOARD_CHART_MAX_RANGE_MS,
  DASHBOARD_CHART_SERIES,
  DASHBOARD_CHART_X_AXIS_EDGE_PADDING,
  DASHBOARD_RANGE_PRESETS,
} from "../dashboard.constants";
import type {
  TDashboardChartProps,
  TDashboardChartTooltipProps,
  TDashboardXAxisTickProps,
} from "../dashboard.types";

function DashboardChartTooltip({ active, payload, label }: TDashboardChartTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 shadow-md">
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-3">
          <div className="h-8 w-[3px] rounded-[3px]" style={{ backgroundColor: entry.color }} />
          <div className="flex flex-col">
            <span className="text-xs leading-4 font-semibold text-[#0A0A0A]">{entry.name}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs leading-4 text-[#737373]">{label}</span>
              <span className="text-xs leading-4 font-semibold text-[#0A0A0A]">{entry.value}%</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DashboardXAxisTick({ x = 0, y = 0, payload, dateLabelsByTime }: TDashboardXAxisTickProps) {
  const tickValue = String(payload?.value ?? "");
  const tickParts = tickValue.split(" ");
  const time = tickParts[tickParts.length - 1];
  const dateLabel = dateLabelsByTime.get(tickValue);
  const tickY = Number(y) + 12;

  return (
    <g transform={`translate(${x},${tickY})`}>
      <text fill="#6B7280" fontSize={11} textAnchor="middle" y={0}>
        {time}
      </text>
      {dateLabel && (
        <text fill="#6B7280" fontSize={11} fontWeight={500} textAnchor="middle" y={16}>
          {dateLabel}
        </text>
      )}
    </g>
  );
}

export default function DashboardChart({
  theme,
  selectedSeries,
  onSelectedSeriesChange,
  category,
  onCategoryChange,
  dateRange,
  onDateRangeChange,
  visibleGraphData,
  xAxisTicks,
  dailyDateLabelsByTime,
  isLoading,
  isChartZoomed,
  isDraggingChart,
  onChartResize,
  onChartWheel,
  onChartPointerDown,
  onChartPointerMove,
  onChartPointerEnd,
}: TDashboardChartProps) {
  const visibleSeries =
    selectedSeries.length === 0
      ? DASHBOARD_CHART_SERIES
      : DASHBOARD_CHART_SERIES.filter((series) => selectedSeries.includes(series.key));

  return (
    <div className="border-general bg-card-card flex w-full flex-col gap-6 rounded-2xl border p-6 shadow-xs">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-general-foreground text-base font-semibold">
            Data Quality Parameter
          </h2>
          <Info className="h-4 w-4 text-slate-400" />
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-2">
          <MultiSelectDropdown
            value={selectedSeries}
            onChange={onSelectedSeriesChange}
            icons={<Settings className="h-3.5 w-3.5 text-slate-500" />}
            placeholder="Chart Option"
            className="h-8 w-[144px] shrink-0 justify-between rounded-lg px-2 text-xs font-medium [&_svg]:size-3.5"
            options={DASHBOARD_CHART_SERIES.map(({ label, key }) => ({ label, value: key }))}
          />
          <SelectDropdown
            value={category}
            onChange={onCategoryChange}
            placeholder="Hourly"
            className="h-8 w-[96px] shrink-0 rounded-lg px-2 text-xs font-medium [&_svg]:size-3.5"
            options={DASHBOARD_CATEGORY_OPTIONS}
          />
          <div className="bg-border hidden h-7 w-px shrink-0 sm:block" />
          <RangePickers
            className="h-8 w-[224px] shrink-0 justify-start gap-1 rounded-lg px-2 text-xs font-medium [&_svg]:size-3.5"
            maxDurationMs={DASHBOARD_CHART_MAX_RANGE_MS}
            maxDate={new Date()}
            additionalPresets={DASHBOARD_RANGE_PRESETS}
            value={{
              from: new Date(dateRange.from),
              to: new Date(dateRange.to),
            }}
            onChange={onDateRangeChange}
          />
        </div>
      </div>

      <div
        className={`h-[300px] w-full select-none ${
          isDraggingChart ? "cursor-grabbing" : isChartZoomed ? "cursor-grab" : ""
        }`}
        onWheel={onChartWheel}
        onPointerDown={onChartPointerDown}
        onPointerMove={onChartPointerMove}
        onPointerUp={onChartPointerEnd}
        onPointerCancel={onChartPointerEnd}
      >
        {isLoading ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height={300} onResize={onChartResize}>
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
                  left: DASHBOARD_CHART_X_AXIS_EDGE_PADDING,
                  right: DASHBOARD_CHART_X_AXIS_EDGE_PADDING,
                }}
                ticks={xAxisTicks}
                interval={0}
                tick={(props) => (
                  <DashboardXAxisTick {...props} dateLabelsByTime={dailyDateLabelsByTime} />
                )}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6B7280", fontSize: 12 }}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip content={<DashboardChartTooltip />} />
              {visibleSeries.map(({ key, label, color }) => (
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
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-2 flex items-center gap-6">
        {visibleSeries.map(({ key, label, color }) => (
          <div className="flex items-center gap-2" key={key}>
            <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
            <span className="text-sm text-slate-600">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
