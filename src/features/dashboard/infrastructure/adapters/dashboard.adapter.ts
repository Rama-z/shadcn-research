import { DashboardFailure } from "../../application/dashboard.failure";
import type {
  DashboardDailySummary,
  DashboardPeriodicSummary,
} from "../../domain/entities/dashboard-summary";
import {
  dashboardDailySummaryDtoSchema,
  dashboardPeriodicSummaryDtoSchema,
} from "../api/dashboard.dto";

export function toDashboardDailySummary(response: unknown): DashboardDailySummary {
  const parsed = dashboardDailySummaryDtoSchema.safeParse(response);
  if (!parsed.success) {
    throw new DashboardFailure("contract", "Dashboard daily summary response is malformed.", {
      cause: parsed.error,
    });
  }

  return parsed.data.data;
}

export function toDashboardPeriodicSummary(response: unknown): DashboardPeriodicSummary {
  const parsed = dashboardPeriodicSummaryDtoSchema.safeParse(response);
  if (!parsed.success) {
    throw new DashboardFailure("contract", "Dashboard periodic summary response is malformed.", {
      cause: parsed.error,
    });
  }

  if (parsed.data.data.labels.some((timestamp) => Number.isNaN(new Date(timestamp).getTime()))) {
    throw new DashboardFailure(
      "contract",
      "Dashboard periodic summary contains an invalid timestamp."
    );
  }

  return {
    timestamps: parsed.data.data.labels,
    datasets: parsed.data.data.datasets.map((dataset) => ({
      label: dataset.label,
      values: dataset.value,
    })),
  };
}
