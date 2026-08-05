import type { TDashboardData } from "@/types";
import type { PointerEvent, WheelEvent } from "react";

import type { TParams } from "@/shared";

export type TDashboardMetricSummary = {
  percentage: number;
  delta: number;
};

export type TDashboardDailySummary = {
  completeness: TDashboardMetricSummary;
  timeliness: TDashboardMetricSummary;
  validity: TDashboardMetricSummary;
};

export type TDashboardChartDataset = {
  label: string;
  value: number[];
};

export type TDashboardGroupedSummary<TLabel extends string | number = number> = {
  labels: TLabel[];
  datasets: TDashboardChartDataset[];
};

export type TDashboardPaginationSort = {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
};

export type TDashboardPageData = {
  dailySummary: TDashboardDailySummary;
  hourlyGroupedSummary: TDashboardGroupedSummary<string>;
  lastUpdated: string;
  content: TDashboardData[];
  totalPages: number;
  number: number;
  numberOfElements: number;
  pageable: {
    offset: number;
    pageNumber: number;
    pageSize: number;
    paged: boolean;
    sort: TDashboardPaginationSort;
  };
  size: number;
  sort: TDashboardPaginationSort;
  totalElements: number;
};

export type TDashboardResponse = {
  data: TDashboardPageData;
  status: string;
  message: string;
};

export type TPeriodicBreachSlaResponse = {
  status: number;
  data: TDashboardGroupedSummary<number>;
  message: string;
};

export type TDashboardQueryParams = TParams & {
  category?: string[];
  minTimestamp?: number;
  maxTimestamp?: number;
};

export type TDashboardChartSeriesKey = "completeness" | "timeliness" | "validity";

export type TDashboardChartSeries = {
  key: TDashboardChartSeriesKey;
  label: string;
  color: string;
};

export type TDashboardCategory = "HOURLY" | "QUARTERLY";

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
