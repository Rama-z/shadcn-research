import axios from "axios";

import { DashboardFailure } from "../application/dashboard.failure";
import type { DashboardGateway, DashboardPeriodicQuery } from "../application/dashboard.gateway";
import { toDashboardDailySummary, toDashboardPeriodicSummary } from "./dashboard.mapper";

const DAILY_SUMMARY_ENDPOINT = "/data-quality/api/v2/summary/daily-breach-sla";
const PERIODIC_SUMMARY_ENDPOINT = "/data-quality/api/v2/summary/periodic-breach-sla";

export interface DashboardHttpClient {
  get(url: string, config?: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export function createDashboardHttpGateway(httpClient: DashboardHttpClient): DashboardGateway {
  return {
    async getDailySummary() {
      try {
        const response = await httpClient.get(DAILY_SUMMARY_ENDPOINT);
        return toDashboardDailySummary(response.data);
      } catch (error) {
        throw toDashboardFailure(error);
      }
    },

    async getPeriodicSummary(query) {
      try {
        const response = await httpClient.get(PERIODIC_SUMMARY_ENDPOINT, {
          params: toDashboardPeriodicApiParams(query),
        });
        return toDashboardPeriodicSummary(response.data);
      } catch (error) {
        throw toDashboardFailure(error);
      }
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

function toDashboardFailure(error: unknown): DashboardFailure {
  if (error instanceof DashboardFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new DashboardFailure("forbidden", "Dashboard request was forbidden.", {
      cause: error,
    });
  }

  return new DashboardFailure("transient", "Dashboard request failed.", { cause: error });
}
