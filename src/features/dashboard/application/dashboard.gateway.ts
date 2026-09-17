import type { DashboardDailySummary, DashboardPeriodicSummary } from "../domain/dashboard-summary";

export type DashboardCategory = "HOURLY" | "QUARTERLY";

export interface DashboardPeriodicQuery {
  readonly category: DashboardCategory;
  readonly fromTimestamp: number;
  readonly toTimestamp: number;
}

export interface DashboardGateway {
  getDailySummary(): Promise<DashboardDailySummary>;
  getPeriodicSummary(query: DashboardPeriodicQuery): Promise<DashboardPeriodicSummary>;
}
