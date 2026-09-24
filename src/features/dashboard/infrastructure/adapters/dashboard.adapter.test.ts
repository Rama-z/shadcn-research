import { describe, expect, it } from "vitest";

import { DashboardFailure } from "../../application/dashboard.failure";
import { toDashboardDailySummary, toDashboardPeriodicSummary } from "./dashboard.adapter";

describe("Dashboard mapper", () => {
  it("removes the daily transport envelope", () => {
    expect(
      toDashboardDailySummary({
        status: 200,
        message: "ok",
        data: {
          completeness: { percentage: 63, delta: 7 },
          timeliness: { percentage: 50, delta: 50 },
          validity: { percentage: 25, delta: -75 },
        },
      })
    ).toEqual({
      completeness: { percentage: 63, delta: 7 },
      timeliness: { percentage: 50, delta: 50 },
      validity: { percentage: 25, delta: -75 },
    });
  });

  it("maps periodic DTO names while preserving tolerant dataset semantics", () => {
    const timestamps = [new Date(2026, 3, 23, 8).getTime(), new Date(2026, 3, 23, 9).getTime()];

    expect(
      toDashboardPeriodicSummary({
        data: {
          labels: timestamps,
          datasets: [
            { label: "Completeness", value: [10] },
            { label: "Unknown", value: [20, 30, 40] },
          ],
        },
      })
    ).toEqual({
      timestamps,
      datasets: [
        { label: "Completeness", values: [10] },
        { label: "Unknown", values: [20, 30, 40] },
      ],
    });
  });

  it("rejects malformed metrics, non-numeric values, and invalid timestamps", () => {
    expect(() =>
      toDashboardDailySummary({
        data: {
          completeness: { percentage: "63", delta: 7 },
          timeliness: { percentage: 50, delta: 50 },
          validity: { percentage: 25, delta: -75 },
        },
      })
    ).toThrowError(DashboardFailure);
    expect(() =>
      toDashboardPeriodicSummary({
        data: { labels: [1], datasets: [{ label: "Validity", value: [Number.NaN] }] },
      })
    ).toThrowError(DashboardFailure);
    expect(() =>
      toDashboardPeriodicSummary({ data: { labels: [1e20], datasets: [] } })
    ).toThrowError(DashboardFailure);
  });
});
