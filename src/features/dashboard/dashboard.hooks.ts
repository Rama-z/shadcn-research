import { format, startOfDay } from "date-fns";
import { useCallback, useMemo, useState, type PointerEvent, type WheelEvent } from "react";
import { useQuery } from "@tanstack/react-query";

import { useThemeStore } from "@/store/theme-store";

import { dashboardQueryOptions, periodicBreachSlaQueryOptions } from "./dashboard.query";
import {
  DASHBOARD_CHART_MIN_ZOOM_POINTS,
  DASHBOARD_CHART_SERIES,
  DASHBOARD_CHART_ZOOM_FACTOR,
} from "./dashboard.constants";
import type {
  TDashboardCategory,
  TDashboardChartPoint,
  TDashboardChartSeriesKey,
  TDashboardDateRange,
  TDashboardDateTimeRange,
  TDashboardDragState,
  TDashboardGroupedSummary,
  TDashboardPageViewModel,
  TDashboardQueryParams,
  TDashboardVisibleRange,
} from "./dashboard.types";

export function useDashboardFetcher({ enabled }: { enabled?: boolean } = {}) {
  return useQuery({
    ...dashboardQueryOptions(),
    enabled,
  });
}

export function usePeriodicBreachSlaFetcher({
  enabled,
  params,
}: {
  enabled?: boolean;
  params?: TDashboardQueryParams;
}) {
  return useQuery({
    ...periodicBreachSlaQueryOptions(params),
    enabled,
  });
}

export function normalizeDatasetLabel(label: string) {
  return label.trim().toLowerCase().replace(/\s+/g, "");
}

export function getDashboardInitialDateRange(referenceDate = new Date()): TDashboardDateRange {
  return {
    from: startOfDay(referenceDate).getTime(),
    to: referenceDate.getTime(),
  };
}

export function formatDashboardLastUpdated(raw?: string | null) {
  if (!raw) return "-";

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? "-" : format(date, "d MMMM yyyy, HH:mm");
}

export function mapPeriodicSummaryToChartData(
  groupedSummary?: TDashboardGroupedSummary
): TDashboardChartPoint[] {
  if (!groupedSummary) return [];

  const datasetByKey = new Map(
    groupedSummary.datasets.map((dataset) => [normalizeDatasetLabel(dataset.label), dataset.value])
  );

  return groupedSummary.labels.map((timestamp, index) => {
    const date = new Date(timestamp);
    const chartPoint: TDashboardChartPoint = {
      time: format(date, "dd MMM HH:mm"),
      dateKey: format(date, "yyyy-MM-dd"),
      dateLabel: format(date, "dd MMM"),
    };

    DASHBOARD_CHART_SERIES.forEach(({ key }) => {
      chartPoint[key] = datasetByKey.get(normalizeDatasetLabel(key))?.[index];
    });

    return chartPoint;
  });
}

export function getDashboardRangeKey(dateRange: TDashboardDateRange) {
  return `${dateRange.from}:${dateRange.to}`;
}

export function getActiveDashboardVisibleRange(
  visibleRange: TDashboardVisibleRange | null,
  rangeKey: string,
  dataLength: number
): TDashboardVisibleRange {
  return visibleRange?.rangeKey === rangeKey
    ? visibleRange
    : { start: 0, end: Math.max(0, dataLength - 1), rangeKey };
}

export function getVisibleDashboardChartData(
  graphData: TDashboardChartPoint[],
  visibleRange: TDashboardVisibleRange
) {
  if (!graphData.length) return [];

  const start = Math.max(0, Math.min(visibleRange.start, graphData.length - 1));
  const end = Math.max(start, Math.min(visibleRange.end, graphData.length - 1));

  return graphData.slice(start, end + 1);
}

export function getDashboardDateLabelsByTime(graphData: TDashboardChartPoint[]) {
  const timesByDate = new Map<string, { label: string; times: string[] }>();

  graphData.forEach(({ dateKey, dateLabel, time }) => {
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
}

export function getDashboardXAxisTicks(
  visibleGraphData: TDashboardChartPoint[],
  chartWidth: number,
  dailyDateLabelsByTime: ReadonlyMap<string, string>
) {
  if (!visibleGraphData.length) return [];

  const preferredHourlyStep =
    visibleGraphData.length > 72 ? 6 : visibleGraphData.length > 24 ? 3 : 1;
  const availableTickCount = Math.max(2, Math.floor((chartWidth || 1024) / 56));
  const responsiveHourlyStep = Math.ceil((visibleGraphData.length - 1) / (availableTickCount - 1));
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
}

export function isDashboardCategory(value: string): value is TDashboardCategory {
  return value === "HOURLY" || value === "QUARTERLY";
}

export function isDashboardChartSeriesKey(value: string): value is TDashboardChartSeriesKey {
  return DASHBOARD_CHART_SERIES.some((series) => series.key === value);
}

export function useDashboardPage(): TDashboardPageViewModel {
  const { theme } = useThemeStore();
  const [selectedSeries, setSelectedSeries] = useState<TDashboardChartSeriesKey[]>([]);
  const [category, setCategory] = useState<TDashboardCategory>("HOURLY");
  const [chartWidth, setChartWidth] = useState(0);
  const [visibleRange, setVisibleRange] = useState<TDashboardVisibleRange | null>(null);
  const [dragState, setDragState] = useState<TDashboardDragState | null>(null);
  const [dateRange, setDateRange] = useState<TDashboardDateRange>(() =>
    getDashboardInitialDateRange()
  );

  const dashboardParams = useMemo<TDashboardQueryParams>(
    () => ({
      category: [category],
      minTimestamp: dateRange.from,
      maxTimestamp: dateRange.to,
    }),
    [category, dateRange]
  );

  const {
    data: dashboardData,
    refetch: refetchDashboard,
    isFetching: isDashboardFetching,
  } = useDashboardFetcher();
  const {
    data: periodicBreachSlaData,
    refetch: refetchPeriodicBreachSla,
    isFetching: isPeriodicBreachSlaFetching,
  } = usePeriodicBreachSlaFetcher({ params: dashboardParams });

  const handleRefresh = useCallback(() => {
    void Promise.all([refetchDashboard(), refetchPeriodicBreachSla()]);
  }, [refetchDashboard, refetchPeriodicBreachSla]);

  const lastUpdated = useMemo(
    () => formatDashboardLastUpdated(dashboardData?.data?.lastUpdated),
    [dashboardData?.data?.lastUpdated]
  );
  const graphData = useMemo(
    () => mapPeriodicSummaryToChartData(periodicBreachSlaData?.data),
    [periodicBreachSlaData?.data]
  );
  const rangeKey = getDashboardRangeKey(dateRange);
  const activeVisibleRange = useMemo(
    () => getActiveDashboardVisibleRange(visibleRange, rangeKey, graphData.length),
    [graphData.length, rangeKey, visibleRange]
  );
  const visibleGraphData = useMemo(
    () => getVisibleDashboardChartData(graphData, activeVisibleRange),
    [activeVisibleRange, graphData]
  );
  const dailyDateLabelsByTime = useMemo(
    () => getDashboardDateLabelsByTime(visibleGraphData),
    [visibleGraphData]
  );
  const xAxisTicks = useMemo(
    () => getDashboardXAxisTicks(visibleGraphData, chartWidth, dailyDateLabelsByTime),
    [chartWidth, dailyDateLabelsByTime, visibleGraphData]
  );

  const isChartZoomed = visibleGraphData.length < graphData.length;
  const isDraggingChart = dragState?.rangeKey === rangeKey;

  const handleSelectedSeriesChange = useCallback((values: string[]) => {
    setSelectedSeries(values.filter(isDashboardChartSeriesKey));
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    if (!isDashboardCategory(value)) return;

    setCategory(value);
  }, []);

  const handleDateRangeChange = useCallback((range: TDashboardDateTimeRange) => {
    setDateRange({
      from: range.from.getTime(),
      to: range.to.getTime(),
    });
  }, []);

  const handleChartResize = useCallback((width: number) => {
    setChartWidth((previousWidth) => (previousWidth === width ? previousWidth : width));
  }, []);

  const handleChartWheel = useCallback(
    (event: WheelEvent<HTMLDivElement>) => {
      event.preventDefault();

      if (graphData.length <= DASHBOARD_CHART_MIN_ZOOM_POINTS) return;

      const currentRange = activeVisibleRange;
      const currentPointCount = currentRange.end - currentRange.start + 1;
      const nextPointCount =
        event.deltaY < 0
          ? Math.max(
              DASHBOARD_CHART_MIN_ZOOM_POINTS,
              Math.floor(currentPointCount * DASHBOARD_CHART_ZOOM_FACTOR)
            )
          : Math.min(graphData.length, Math.ceil(currentPointCount / DASHBOARD_CHART_ZOOM_FACTOR));

      if (nextPointCount === currentPointCount) return;

      const bounds = event.currentTarget.getBoundingClientRect();
      if (!bounds.width) return;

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
    },
    [activeVisibleRange, graphData.length, rangeKey]
  );

  const handleChartPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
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
    },
    [activeVisibleRange.start, isChartZoomed, rangeKey, visibleGraphData.length]
  );

  const handleChartPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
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
    },
    [activeVisibleRange.start, dragState, graphData.length, rangeKey]
  );

  const handleChartPointerEnd = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (dragState?.pointerId !== event.pointerId) return;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setDragState(null);
    },
    [dragState?.pointerId]
  );

  return {
    dailySummary: dashboardData?.data?.dailySummary,
    lastUpdated,
    isLoading: isDashboardFetching,
    isRefreshing: isDashboardFetching || isPeriodicBreachSlaFetching,
    onRefresh: handleRefresh,
    chart: {
      theme,
      selectedSeries,
      onSelectedSeriesChange: handleSelectedSeriesChange,
      category,
      onCategoryChange: handleCategoryChange,
      dateRange,
      onDateRangeChange: handleDateRangeChange,
      visibleGraphData,
      xAxisTicks,
      dailyDateLabelsByTime,
      isLoading: isPeriodicBreachSlaFetching,
      isChartZoomed,
      isDraggingChart,
      onChartResize: handleChartResize,
      onChartWheel: handleChartWheel,
      onChartPointerDown: handleChartPointerDown,
      onChartPointerMove: handleChartPointerMove,
      onChartPointerEnd: handleChartPointerEnd,
    },
  };
}
