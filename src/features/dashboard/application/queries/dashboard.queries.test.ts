import { describe, expect, it, vi } from "vitest";

import { DashboardFailure } from "../dashboard.failure";
import type { DashboardRepository } from "../../domain/repositories/dashboard.repository";
import {
  createDashboardQueries,
  dashboardKeys,
  shouldRetryDashboardQuery,
} from "./dashboard.queries";

describe("Dashboard query adapter", () => {
  const query = { category: "HOURLY", fromTimestamp: 1, toTimestamp: 2 } as const;

  it("uses injected gateway methods behind stable query keys", async () => {
    const dailySummary = {
      completeness: { percentage: 1, delta: 2 },
      timeliness: { percentage: 3, delta: 4 },
      validity: { percentage: 5, delta: 6 },
    };
    const repository: DashboardRepository = {
      getDailySummary: vi.fn().mockResolvedValue(dailySummary),
      getPeriodicSummary: vi.fn().mockResolvedValue({ timestamps: [], datasets: [] }),
    };
    const queries = createDashboardQueries(repository);
    const daily = queries.daily();
    const periodic = queries.periodic(query);

    expect(daily.queryKey).toEqual(dashboardKeys.daily());
    expect(periodic.queryKey).toEqual(dashboardKeys.periodic(query));
    await expect(daily.queryFn?.({} as never)).resolves.toBe(dailySummary);
    await expect(periodic.queryFn?.({} as never)).resolves.toEqual({
      timestamps: [],
      datasets: [],
    });
    expect(repository.getPeriodicSummary).toHaveBeenCalledWith(query);
  });

  it("retries only the first transient failure", () => {
    const transient = new DashboardFailure("transient", "offline");
    expect(shouldRetryDashboardQuery(0, transient)).toBe(true);
    expect(shouldRetryDashboardQuery(1, transient)).toBe(false);
    expect(shouldRetryDashboardQuery(0, new DashboardFailure("contract", "bad"))).toBe(false);
    expect(shouldRetryDashboardQuery(0, new DashboardFailure("forbidden", "no"))).toBe(false);
  });
});
