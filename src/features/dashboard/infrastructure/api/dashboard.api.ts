import type { DashboardPeriodicQuery } from "../../domain/repositories/dashboard.repository";

const DAILY_SUMMARY_ENDPOINT = "/data-quality/api/v2/summary/daily-breach-sla";
const PERIODIC_SUMMARY_ENDPOINT = "/data-quality/api/v2/summary/periodic-breach-sla";

export interface DashboardHttpClient {
  get(url: string, config?: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export interface DashboardApi {
  getDailySummary(): Promise<unknown>;
  getPeriodicSummary(query: DashboardPeriodicQuery): Promise<unknown>;
}

export function createDashboardApi(httpClient: DashboardHttpClient): DashboardApi {
  return {
    async getDailySummary() {
      return (await httpClient.get(DAILY_SUMMARY_ENDPOINT)).data;
    },
    async getPeriodicSummary(query) {
      return (
        await httpClient.get(PERIODIC_SUMMARY_ENDPOINT, {
          params: toDashboardPeriodicApiParams(query),
        })
      ).data;
    },
  };
}

export function toDashboardPeriodicApiParams(
  query: DashboardPeriodicQuery
): Record<string, unknown> {
  return {
    category: [query.category],
    minTimestamp: query.fromTimestamp,
    maxTimestamp: query.toTimestamp,
  };
}
