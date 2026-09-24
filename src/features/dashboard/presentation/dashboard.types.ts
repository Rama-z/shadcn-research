import type { PointerEvent, WheelEvent } from "react";

import type { DashboardCategory } from "../domain/repositories/dashboard.repository";
import type { DashboardDailySummary } from "../domain/entities/dashboard-summary";

export type TDashboardDailySummary = DashboardDailySummary;

export type TDashboardChartSeriesKey = "completeness" | "timeliness" | "validity";

export type TDashboardChartSeries = {
  key: TDashboardChartSeriesKey;
  label: string;
  color: string;
};

export type TDashboardCategory = DashboardCategory;

export type TDashboardCategoryOption = {
  label: string;
  value: TDashboardCategory;
};

export type TDashboardDateRange = {
  from: number;
  to: number;
};

export type TDashboardDateTimeRange = {
  from: Date;
  to: Date;
};

export type TDashboardDateRangePreset = {
  label: string;
  getRange: () => TDashboardDateTimeRange;
};

export type TDashboardChartPoint = {
  time: string;
  dateKey: string;
  dateLabel: string;
  completeness?: number;
  timeliness?: number;
  validity?: number;
};

export type TDashboardVisibleRange = {
  start: number;
  end: number;
  rangeKey: string;
};

export type TDashboardDragState = {
  pointerId: number;
  startX: number;
  start: number;
  pointCount: number;
  rangeKey: string;
};

export type TDashboardChartTooltipEntry = {
  color: string;
  name: string;
  value: number;
};

export type TDashboardChartTooltipProps = {
  active?: boolean;
  payload?: TDashboardChartTooltipEntry[];
  label?: string;
};

export type TDashboardXAxisTickProps = {
  x?: number | string;
  y?: number | string;
  payload?: {
    value?: number | string;
  };
  dateLabelsByTime: ReadonlyMap<string, string>;
};

export type TDashboardCardProps = {
  title: string;
  value: number;
  percentage: number;
  icon: string;
  iconAlt?: string;
  isLoading?: boolean;
};

export type TDashboardBannerProps = {
  dailySummary?: TDashboardDailySummary;
  lastUpdated: string;
  isRefreshing: boolean;
  isLoading: boolean;
  onRefresh: () => void;
};

export type TDashboardChartProps = {
  theme: "light" | "dark";
  selectedSeries: TDashboardChartSeriesKey[];
  onSelectedSeriesChange: (value: string[]) => void;
  category: TDashboardCategory;
  onCategoryChange: (value: string) => void;
  dateRange: TDashboardDateRange;
  onDateRangeChange: (range: TDashboardDateTimeRange) => void;
  visibleGraphData: TDashboardChartPoint[];
  xAxisTicks: string[];
  dailyDateLabelsByTime: ReadonlyMap<string, string>;
  isLoading: boolean;
  isChartZoomed: boolean;
  isDraggingChart: boolean;
  onChartResize: (width: number) => void;
  onChartWheel: (event: WheelEvent<HTMLDivElement>) => void;
  onChartPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onChartPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onChartPointerEnd: (event: PointerEvent<HTMLDivElement>) => void;
};

export type TDashboardPageViewModel = {
  dailySummary?: TDashboardDailySummary;
  lastUpdated: string;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  chart: TDashboardChartProps;
};
