export type DashboardMetricKey = "completeness" | "timeliness" | "validity";

export interface DashboardMetricSummary {
  readonly percentage: number;
  readonly delta: number;
}

export interface DashboardDailySummary {
  readonly completeness: DashboardMetricSummary;
  readonly timeliness: DashboardMetricSummary;
  readonly validity: DashboardMetricSummary;
}

export interface DashboardChartDataset {
  readonly label: string;
  readonly values: readonly number[];
}

export interface DashboardPeriodicSummary {
  readonly timestamps: readonly number[];
  readonly datasets: readonly DashboardChartDataset[];
}
