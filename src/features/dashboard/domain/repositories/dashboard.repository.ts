import type {
  DashboardDailySummary,
  DashboardPeriodicSummary,
} from "../entities/dashboard-summary";

export type DashboardCategory = "HOURLY" | "QUARTERLY";

export interface DashboardPeriodicQuery {
  readonly category: DashboardCategory;
  readonly fromTimestamp: number;
  readonly toTimestamp: number;
}

export interface DashboardRepository {
  getDailySummary(): Promise<DashboardDailySummary>;
  getPeriodicSummary(query: DashboardPeriodicQuery): Promise<DashboardPeriodicSummary>;
}
