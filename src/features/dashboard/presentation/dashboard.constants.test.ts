import { describe, expect, it } from "vitest";

import {
  DASHBOARD_CATEGORY_OPTIONS,
  DASHBOARD_CHART_MAX_RANGE_MS,
  DASHBOARD_CHART_MIN_ZOOM_POINTS,
  DASHBOARD_CHART_SERIES,
  DASHBOARD_CHART_X_AXIS_EDGE_PADDING,
  DASHBOARD_CHART_ZOOM_FACTOR,
  DASHBOARD_RANGE_PRESETS,
} from "./dashboard.constants";

describe("dashboard constants", () => {
  it("defines the supported chart series and categories", () => {
    expect(DASHBOARD_CHART_SERIES.map(({ key }) => key)).toEqual([
      "completeness",
      "timeliness",
      "validity",
    ]);
    expect(DASHBOARD_CATEGORY_OPTIONS).toEqual([
      { label: "Hourly", value: "HOURLY" },
      { label: "Quarterly", value: "QUARTERLY" },
    ]);
  });

  it("defines chart zoom and range constraints", () => {
    expect(DASHBOARD_CHART_MAX_RANGE_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(DASHBOARD_CHART_MIN_ZOOM_POINTS).toBe(6);
    expect(DASHBOARD_CHART_ZOOM_FACTOR).toBe(0.75);
    expect(DASHBOARD_CHART_X_AXIS_EDGE_PADDING).toBe(24);
  });

  it("provides a last-24-hours range preset", () => {
    const { from, to } = DASHBOARD_RANGE_PRESETS[0].getRange();

    expect(to.getTime() - from.getTime()).toBe(24 * 60 * 60 * 1000);
    expect(DASHBOARD_RANGE_PRESETS[0].label).toBe("Last 24 Hours");
  });
});
