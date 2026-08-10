import { act, renderHook } from "@testing-library/react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useQueryMock, useThemeStoreMock } = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
  useThemeStoreMock: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();

  return {
    ...actual,
    useQuery: useQueryMock,
  };
});

vi.mock("@/store/theme-store", () => ({
  useThemeStore: useThemeStoreMock,
}));

import { useDashboardPage } from "./dashboard.hooks";

const refetchDashboard = vi.fn();
const refetchPeriodic = vi.fn();

function createPeriodicResponse(length = 20) {
  const labels = Array.from({ length }, (_, index) => new Date(2026, 3, 23, index, 0).getTime());

  return {
    data: {
      labels,
      datasets: [
        { label: "Completeness", value: labels.map((_, index) => index + 1) },
        { label: "Timeliness", value: labels.map((_, index) => index + 11) },
        { label: "Validity", value: labels.map((_, index) => index + 21) },
      ],
    },
  };
}

const dailyResponse = {
  status: 200,
  data: {
    completeness: { percentage: 12, delta: 3 },
    timeliness: { percentage: 24, delta: -2 },
    validity: { percentage: 36, delta: 0 },
  },
  message: "Successfully fetch summary",
};

let dailyQueryResult: {
  data?: typeof dailyResponse;
  dataUpdatedAt: number;
  isFetching: boolean;
  refetch: typeof refetchDashboard;
};
let periodicQueryResult: {
  data?: ReturnType<typeof createPeriodicResponse>;
  isFetching: boolean;
  refetch: typeof refetchPeriodic;
};

beforeEach(() => {
  refetchDashboard.mockReset().mockResolvedValue({});
  refetchPeriodic.mockReset().mockResolvedValue({});
  useThemeStoreMock.mockReturnValue({ theme: "dark" });

  dailyQueryResult = {
    data: dailyResponse,
    dataUpdatedAt: new Date(2026, 3, 23, 20, 30).getTime(),
    isFetching: false,
    refetch: refetchDashboard,
  };
  periodicQueryResult = {
    data: createPeriodicResponse(),
    isFetching: false,
    refetch: refetchPeriodic,
  };

  useQueryMock.mockImplementation((options: { queryKey: readonly unknown[] }) =>
    options.queryKey[1] === "daily-breach-sla" ? dailyQueryResult : periodicQueryResult
  );
});

function createWheelEvent({
  deltaY,
  width = 100,
  clientX = 50,
}: {
  deltaY: number;
  width?: number;
  clientX?: number;
}) {
  return {
    deltaY,
    clientX,
    preventDefault: vi.fn(),
    currentTarget: {
      getBoundingClientRect: () => ({ left: 0, width }),
    },
  } as unknown as ReactWheelEvent<HTMLDivElement>;
}

function createPointerTarget(width = 100) {
  return {
    getBoundingClientRect: () => ({ left: 0, width }),
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
    hasPointerCapture: vi.fn(() => true),
  };
}

function createPointerEvent(
  currentTarget: ReturnType<typeof createPointerTarget>,
  overrides: Partial<{
    button: number;
    clientX: number;
    pointerId: number;
  }> = {}
) {
  return {
    button: 0,
    clientX: 50,
    pointerId: 1,
    preventDefault: vi.fn(),
    currentTarget,
    ...overrides,
  } as unknown as ReactPointerEvent<HTMLDivElement>;
}

describe("useDashboardPage", () => {
  it("maps query data and updates dashboard filters and refresh state", () => {
    const { result } = renderHook(() => useDashboardPage());

    expect(result.current.dailySummary).toEqual(dailyResponse.data);
    expect(result.current.lastUpdated).toBe("23 April 2026, 20:30");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isRefreshing).toBe(false);
    expect(result.current.chart.theme).toBe("dark");
    expect(result.current.chart.visibleGraphData).toHaveLength(20);

    act(() => {
      result.current.onRefresh();
      result.current.chart.onSelectedSeriesChange(["validity", "not-a-series"]);
      result.current.chart.onCategoryChange("NOT_A_CATEGORY");
    });

    expect(refetchDashboard).toHaveBeenCalledOnce();
    expect(refetchPeriodic).toHaveBeenCalledOnce();
    expect(result.current.chart.selectedSeries).toEqual(["validity"]);
    expect(result.current.chart.category).toBe("HOURLY");

    act(() => {
      result.current.chart.onCategoryChange("QUARTERLY");
      result.current.chart.onDateRangeChange({
        from: new Date(2026, 3, 24),
        to: new Date(2026, 3, 24, 12),
      });
      result.current.chart.onChartResize(640);
      result.current.chart.onChartResize(640);
    });

    expect(result.current.chart.category).toBe("QUARTERLY");
    expect(result.current.chart.dateRange).toEqual({
      from: new Date(2026, 3, 24).getTime(),
      to: new Date(2026, 3, 24, 12).getTime(),
    });
    expect(result.current.chart.isChartZoomed).toBe(false);
  });

  it("zooms the chart in and out while preserving a focus point", () => {
    const { result } = renderHook(() => useDashboardPage());

    const zoomInEvent = createWheelEvent({ deltaY: -1, clientX: 50 });
    act(() => result.current.chart.onChartWheel(zoomInEvent));

    expect(zoomInEvent.preventDefault).toHaveBeenCalledOnce();
    expect(result.current.chart.visibleGraphData).toHaveLength(15);
    expect(result.current.chart.isChartZoomed).toBe(true);

    const zoomOutEvent = createWheelEvent({ deltaY: 1, clientX: 50 });
    act(() => result.current.chart.onChartWheel(zoomOutEvent));

    expect(result.current.chart.visibleGraphData).toHaveLength(20);
    expect(result.current.chart.isChartZoomed).toBe(false);

    const unchangedEvent = createWheelEvent({ deltaY: 1 });
    act(() => result.current.chart.onChartWheel(unchangedEvent));
    expect(unchangedEvent.preventDefault).toHaveBeenCalledOnce();

    const zeroWidthEvent = createWheelEvent({ deltaY: -1, width: 0 });
    act(() => result.current.chart.onChartWheel(zeroWidthEvent));
    expect(result.current.chart.visibleGraphData).toHaveLength(20);
  });

  it("skips zooming when there are too few chart points", () => {
    periodicQueryResult = {
      data: createPeriodicResponse(6),
      isFetching: false,
      refetch: refetchPeriodic,
    };
    const { result } = renderHook(() => useDashboardPage());
    const event = createWheelEvent({ deltaY: -1 });

    act(() => result.current.chart.onChartWheel(event));

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(result.current.chart.visibleGraphData).toHaveLength(6);
    expect(result.current.chart.isChartZoomed).toBe(false);
  });

  it("pans a zoomed chart with pointer events and releases capture", () => {
    const { result } = renderHook(() => useDashboardPage());
    const target = createPointerTarget();

    act(() => {
      result.current.chart.onChartPointerMove(createPointerEvent(target, { pointerId: 99 }));
      result.current.chart.onChartPointerEnd(createPointerEvent(target, { pointerId: 99 }));
    });

    expect(target.setPointerCapture).not.toHaveBeenCalled();
    expect(target.releasePointerCapture).not.toHaveBeenCalled();

    act(() => result.current.chart.onChartWheel(createWheelEvent({ deltaY: -1 })));
    expect(result.current.chart.isChartZoomed).toBe(true);

    act(() => {
      result.current.chart.onChartPointerDown(
        createPointerEvent(target, { button: 1, pointerId: 1 })
      );
    });
    expect(target.setPointerCapture).not.toHaveBeenCalled();

    act(() => {
      result.current.chart.onChartPointerDown(createPointerEvent(target));
    });
    expect(target.setPointerCapture).toHaveBeenCalledWith(1);
    expect(result.current.chart.isDraggingChart).toBe(true);

    const zeroWidthTarget = createPointerTarget(0);
    act(() => {
      result.current.chart.onChartPointerMove(createPointerEvent(zeroWidthTarget, { clientX: 0 }));
    });

    const unchangedPosition = createPointerEvent(target, { clientX: 50 });
    act(() => result.current.chart.onChartPointerMove(unchangedPosition));
    expect(result.current.chart.isDraggingChart).toBe(true);

    act(() => {
      result.current.chart.onChartPointerMove(createPointerEvent(target, { clientX: 0 }));
    });
    expect(result.current.chart.visibleGraphData).toHaveLength(15);

    target.hasPointerCapture.mockReturnValueOnce(false);
    act(() => result.current.chart.onChartPointerEnd(createPointerEvent(target)));
    expect(target.releasePointerCapture).not.toHaveBeenCalled();
    expect(result.current.chart.isDraggingChart).toBe(false);

    act(() =>
      result.current.chart.onChartPointerDown(createPointerEvent(target, { pointerId: 2 }))
    );
    target.hasPointerCapture.mockReturnValue(true);
    act(() => result.current.chart.onChartPointerEnd(createPointerEvent(target, { pointerId: 2 })));
    expect(target.releasePointerCapture).toHaveBeenCalledWith(2);
    expect(result.current.chart.isDraggingChart).toBe(false);
  });

  it("handles loading and empty query responses", () => {
    dailyQueryResult = {
      data: undefined,
      dataUpdatedAt: 0,
      isFetching: true,
      refetch: refetchDashboard,
    };
    periodicQueryResult = {
      data: undefined,
      isFetching: true,
      refetch: refetchPeriodic,
    };

    const { result } = renderHook(() => useDashboardPage());

    expect(result.current.dailySummary).toBeUndefined();
    expect(result.current.lastUpdated).toBe("-");
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.chart.visibleGraphData).toEqual([]);
    expect(result.current.chart.xAxisTicks).toEqual([]);
  });
});
