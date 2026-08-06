import { describe, expect, it, vi } from "vitest";

const { getDashboardDataMock, getPeriodicBreachSlaDataMock } = vi.hoisted(() => ({
  getDashboardDataMock: vi.fn(),
  getPeriodicBreachSlaDataMock: vi.fn(),
}));

vi.mock("./dashboard.api", () => ({
  getDashboardData: getDashboardDataMock,
  getPeriodicBreachSlaData: getPeriodicBreachSlaDataMock,
}));

import {
  dashboardKeys,
  dashboardQueryOptions,
  periodicBreachSlaQueryOptions,
} from "./dashboard.query";

describe("dashboard query options", () => {
  it("builds stable keys for daily and periodic data", () => {
    const params = { category: ["HOURLY"], minTimestamp: 1, maxTimestamp: 2 };

    expect(dashboardKeys.all).toEqual(["dashboard"]);
    expect(dashboardKeys.dailyBreachSla()).toEqual(["dashboard", "daily-breach-sla"]);
    expect(dashboardKeys.periodicBreachSla()).toEqual(["dashboard", "periodic-breach-sla", {}]);
    expect(dashboardKeys.periodicBreachSla(params)).toEqual([
      "dashboard",
      "periodic-breach-sla",
      params,
    ]);
  });

  it("exposes the daily query function and key", async () => {
    const options = dashboardQueryOptions();
    getDashboardDataMock.mockResolvedValue({ status: "success" });
    const queryFn = options.queryFn;

    if (!queryFn) throw new Error("Daily dashboard query function is missing");

    await queryFn({} as Parameters<typeof queryFn>[0]);

    expect(options.queryKey).toEqual(["dashboard", "daily-breach-sla"]);
    expect(getDashboardDataMock).toHaveBeenCalledOnce();
  });

  it("passes periodic params to the periodic query function", async () => {
    const params = { category: ["QUARTERLY"], minTimestamp: 3 };
    const options = periodicBreachSlaQueryOptions(params);
    getPeriodicBreachSlaDataMock.mockResolvedValue({ status: 200 });
    const queryFn = options.queryFn;

    if (!queryFn) throw new Error("Periodic dashboard query function is missing");

    await queryFn({} as Parameters<typeof queryFn>[0]);

    expect(options.queryKey).toEqual(["dashboard", "periodic-breach-sla", params]);
    expect(getPeriodicBreachSlaDataMock).toHaveBeenCalledWith(params);
  });
});
