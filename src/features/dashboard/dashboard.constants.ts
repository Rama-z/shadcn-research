import type {
  TDashboardCategoryOption,
  TDashboardChartSeries,
  TDashboardDateRangePreset,
} from "./dashboard.types";

export const DASHBOARD_CHART_SERIES = [
  { key: "completeness", label: "Completeness", color: "#3B82F6" },
  { key: "timeliness", label: "Timeliness", color: "#F59E0B" },
  { key: "validity", label: "Validity", color: "#10B981" },
] as const satisfies readonly TDashboardChartSeries[];

export const DASHBOARD_CATEGORY_OPTIONS: TDashboardCategoryOption[] = [
  { label: "Hourly", value: "HOURLY" },
  { label: "Quarterly", value: "QUARTERLY" },
];

export const DASHBOARD_RANGE_PRESETS: TDashboardDateRangePreset[] = [
  {
    label: "Last 24 Hours",
    getRange: () => {
      const to = new Date();
      return { from: new Date(to.getTime() - 24 * 60 * 60 * 1000), to };
    },
  },
];

export const DASHBOARD_CHART_MAX_RANGE_MS = 7 * 24 * 60 * 60 * 1000;
export const DASHBOARD_CHART_MIN_ZOOM_POINTS = 6;
export const DASHBOARD_CHART_ZOOM_FACTOR = 0.75;
export const DASHBOARD_CHART_X_AXIS_EDGE_PADDING = 24;
