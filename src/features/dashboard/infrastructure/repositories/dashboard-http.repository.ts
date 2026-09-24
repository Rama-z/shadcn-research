import axios from "axios";

import { DashboardFailure } from "../../application/dashboard.failure";
import type {
  DashboardPeriodicQuery,
  DashboardRepository,
} from "../../domain/repositories/dashboard.repository";
import { toDashboardDailySummary, toDashboardPeriodicSummary } from "../adapters/dashboard.adapter";
import type { DashboardApi } from "../api/dashboard.api";

export class DashboardHttpRepository implements DashboardRepository {
  constructor(private readonly api: DashboardApi) {}

  async getDailySummary() {
    try {
      return toDashboardDailySummary(await this.api.getDailySummary());
    } catch (error) {
      throw toDashboardFailure(error);
    }
  }

  async getPeriodicSummary(query: DashboardPeriodicQuery) {
    try {
      return toDashboardPeriodicSummary(await this.api.getPeriodicSummary(query));
    } catch (error) {
      throw toDashboardFailure(error);
    }
  }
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
