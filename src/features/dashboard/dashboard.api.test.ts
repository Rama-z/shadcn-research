import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
  },
}));

import { getDashboardData, getPeriodicBreachSlaData } from "./dashboard.api";

describe("dashboard API", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("returns the daily dashboard response", async () => {
    const data = {
      status: 200,
      data: {
        completeness: { percentage: 63, delta: 7 },
        timeliness: { percentage: 50, delta: 50 },
        validity: { percentage: 25, delta: -75 },
      },
      message: "Successfully fetch summary",
    };
    getMock.mockResolvedValue({ data });

    await expect(getDashboardData()).resolves.toBe(data);
    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v2/summary/daily-breach-sla");
  });

  it("maps a daily API error into a user-facing message", async () => {
    const apiError = { response: { data: { message: "Service unavailable" } } };
    getMock.mockRejectedValue(apiError);

    await expect(getDashboardData()).rejects.toMatchObject({
      message: "Gagal memuat data dashboard: Service unavailable",
      cause: apiError,
    });
  });

  it("uses a generic daily API error when the response has no message", async () => {
    const apiError = new Error("Network error");
    getMock.mockRejectedValue(apiError);

    await expect(getDashboardData()).rejects.toMatchObject({
      message: "Terjadi kesalahan sistem saat memuat data dashboard. Silakan coba lagi.",
      cause: apiError,
    });
  });

  it("removes undefined params before requesting periodic data", async () => {
    const data = { status: 200, data: { labels: [], datasets: [] } };
    getMock.mockResolvedValue({ data });

    await expect(
      getPeriodicBreachSlaData({
        category: ["HOURLY"],
        minTimestamp: 100,
        maxTimestamp: undefined,
      })
    ).resolves.toBe(data);

    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v2/summary/periodic-breach-sla", {
      params: { category: ["HOURLY"], minTimestamp: 100 },
    });
  });

  it("supports periodic requests without params", async () => {
    const data = { status: 200, data: { labels: [], datasets: [] } };
    getMock.mockResolvedValue({ data });

    await expect(getPeriodicBreachSlaData()).resolves.toBe(data);
    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v2/summary/periodic-breach-sla", {
      params: undefined,
    });
  });

  it("maps a periodic API error into a user-facing message", async () => {
    const apiError = { response: { data: { message: "Invalid range" } } };
    getMock.mockRejectedValue(apiError);

    await expect(getPeriodicBreachSlaData()).rejects.toMatchObject({
      message: "Gagal memuat data line chart: Invalid range",
      cause: apiError,
    });
  });

  it("uses a generic periodic API error when the response has no message", async () => {
    const apiError = new Error("Network error");
    getMock.mockRejectedValue(apiError);

    await expect(getPeriodicBreachSlaData()).rejects.toMatchObject({
      message: "Terjadi kesalahan sistem saat memuat data line chart. Silakan coba lagi.",
      cause: apiError,
    });
  });
});
