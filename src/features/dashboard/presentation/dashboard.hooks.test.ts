import { describe, expect, it } from "vitest";

import {
  formatDashboardLastUpdated,
  getActiveDashboardVisibleRange,
  getDashboardDateLabelsByTime,
  getDashboardInitialDateRange,
  getDashboardRangeKey,
  getDashboardXAxisTicks,
  getVisibleDashboardChartData,
  isDashboardCategory,
  isDashboardChartSeriesKey,
  mapPeriodicSummaryToChartData,
  normalizeDatasetLabel,
} from "./dashboard.hooks";

describe("dashboard helpers", () => {
  it("normalizes dataset labels before matching API datasets", () => {
    expect(normalizeDatasetLabel("  Data  Quality Parameter ")).toBe("dataqualityparameter");
  });

  it("creates a date range from the beginning of the reference day to the reference time", () => {
    const referenceDate = new Date(2026, 3, 23, 20, 30);

    expect(getDashboardInitialDateRange(referenceDate)).toEqual({
      from: new Date(2026, 3, 23).getTime(),
      to: referenceDate.getTime(),
    });
  });

  it("formats valid timestamps and falls back for missing or invalid values", () => {
    const updatedAt = new Date(2026, 3, 23, 20, 30).toISOString();

    expect(formatDashboardLastUpdated(updatedAt)).toBe("23 April 2026, 20:30");
    expect(formatDashboardLastUpdated()).toBe("-");
    expect(formatDashboardLastUpdated("not-a-date")).toBe("-");
  });

  it("maps grouped periodic summaries into chart points and matches dataset labels", () => {
    const firstTimestamp = new Date(2026, 3, 23, 8, 0).getTime();
    const secondTimestamp = new Date(2026, 3, 23, 9, 0).getTime();

    expect(
      mapPeriodicSummaryToChartData({
        timestamps: [firstTimestamp, secondTimestamp],
        datasets: [
          { label: " Completeness ", values: [12, 14] },
          { label: "TIMELINESS", values: [20, 22] },
          { label: "validity", values: [30, 32] },
        ],
      })
    ).toEqual([
      {
        time: "23 Apr 08:00",
        dateKey: "2026-04-23",
        dateLabel: "23 Apr",
        completeness: 12,
        timeliness: 20,
        validity: 30,
      },
      {
        time: "23 Apr 09:00",
        dateKey: "2026-04-23",
        dateLabel: "23 Apr",
        completeness: 14,
        timeliness: 22,
        validity: 32,
      },
    ]);
  });

  it("returns no chart points when the grouped summary is unavailable", () => {
    expect(mapPeriodicSummaryToChartData()).toEqual([]);
  });

  it("keeps a visible range only when it belongs to the current date range", () => {
    const currentRange = { start: 2, end: 8, rangeKey: "current" };

    expect(getActiveDashboardVisibleRange(currentRange, "current", 20)).toBe(currentRange);
    expect(getActiveDashboardVisibleRange(currentRange, "next", 0)).toEqual({
      start: 0,
      end: 0,
      rangeKey: "next",
    });
  });

  it("clamps visible chart data to valid indexes", () => {
    const graphData = [
      { time: "a", dateKey: "1", dateLabel: "1" },
      { time: "b", dateKey: "1", dateLabel: "1" },
      { time: "c", dateKey: "1", dateLabel: "1" },
    ];

    expect(
      getVisibleDashboardChartData(graphData, { start: -2, end: 10, rangeKey: "range" })
    ).toEqual(graphData);
    expect(getVisibleDashboardChartData([], { start: 0, end: 0, rangeKey: "range" })).toEqual([]);
  });

  it("assigns date labels to the middle time of each day", () => {
    const graphData = [
      { time: "23 Apr 08:00", dateKey: "2026-04-23", dateLabel: "23 Apr" },
      { time: "23 Apr 09:00", dateKey: "2026-04-23", dateLabel: "23 Apr" },
      { time: "24 Apr 08:00", dateKey: "2026-04-24", dateLabel: "24 Apr" },
    ];

    expect(Array.from(getDashboardDateLabelsByTime(graphData))).toEqual([
      ["23 Apr 09:00", "23 Apr"],
      ["24 Apr 08:00", "24 Apr"],
    ]);
  });

  it("keeps chart endpoints and prioritized daily labels in the x-axis ticks", () => {
    const graphData = Array.from({ length: 5 }, (_, index) => ({
      time: `23 Apr 0${index}:00`,
      dateKey: "2026-04-23",
      dateLabel: "23 Apr",
    }));

    expect(
      getDashboardXAxisTicks(graphData, 112, new Map([[graphData[2].time, "23 Apr"]]))
    ).toEqual(["23 Apr 00:00", "23 Apr 02:00", "23 Apr 04:00"]);
  });

  it("builds range keys and validates dashboard filter values", () => {
    expect(getDashboardRangeKey({ from: 1, to: 2 })).toBe("1:2");
    expect(isDashboardCategory("HOURLY")).toBe(true);
    expect(isDashboardCategory("DAILY")).toBe(false);
    expect(isDashboardChartSeriesKey("validity")).toBe(true);
    expect(isDashboardChartSeriesKey("accuracy")).toBe(false);
  });
});
