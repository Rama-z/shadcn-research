import axios, { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDashboardApi, toDashboardPeriodicApiParams } from "../api/dashboard.api";
import { DashboardHttpRepository } from "./dashboard-http.repository";

const dailyResponse = {
  data: {
    completeness: { percentage: 63, delta: 7 },
    timeliness: { percentage: 50, delta: 50 },
    validity: { percentage: 25, delta: -75 },
  },
};

describe("Dashboard HTTP repository", () => {
  const get = vi.fn();
  const repository = new DashboardHttpRepository(createDashboardApi({ get }));

  beforeEach(() => get.mockReset());

  it("loads and maps the daily summary", async () => {
    get.mockResolvedValue({ data: dailyResponse });

    await expect(repository.getDailySummary()).resolves.toEqual(dailyResponse.data);
    expect(get).toHaveBeenCalledWith("/data-quality/api/v2/summary/daily-breach-sla");
  });

  it("maps the small periodic query interface to the backend contract", async () => {
    get.mockResolvedValue({ data: { data: { labels: [], datasets: [] } } });
    const query = { category: "QUARTERLY", fromTimestamp: 100, toTimestamp: 200 } as const;

    await expect(repository.getPeriodicSummary(query)).resolves.toEqual({
      timestamps: [],
      datasets: [],
    });
    expect(get).toHaveBeenCalledWith("/data-quality/api/v2/summary/periodic-breach-sla", {
      params: {
        category: ["QUARTERLY"],
        minTimestamp: 100,
        maxTimestamp: 200,
      },
    });
    expect(toDashboardPeriodicApiParams(query)).toEqual({
      category: ["QUARTERLY"],
      minTimestamp: 100,
      maxTimestamp: 200,
    });
  });

  it("translates forbidden and transport failures", async () => {
    get.mockRejectedValueOnce(
      new AxiosError("forbidden", "403", undefined, undefined, {
        data: undefined,
        status: 403,
        statusText: "Forbidden",
        headers: {},
        config: { headers: new axios.AxiosHeaders() },
      })
    );
    await expect(repository.getDailySummary()).rejects.toMatchObject({ kind: "forbidden" });

    get.mockRejectedValueOnce(new Error("offline"));
    await expect(repository.getDailySummary()).rejects.toMatchObject({ kind: "transient" });
  });
});
