import { describe, expect, it } from "vitest";

import { DataQualityFailure } from "../application/data-quality.failure";
import { toDataQualityPage, toDataQualityRegions } from "./data-quality.mapper";

const baseRecord = {
  id: 1,
  timestamp: 1_700_000_000_000,
  filename: "sample.csv",
  ipSource: "10.0.0.1",
  region: "JAWA",
  vendor: "HUAWEI",
  category: "HOURLY",
  neType: "PM_RAN",
};

function page(content: unknown[]) {
  return {
    status: "success",
    ignored: true,
    data: { content, totalPages: 3, totalElements: 21, ignored: true },
  };
}

describe("Data Quality mapper", () => {
  it("maps all three record kinds and removes the transport envelope", () => {
    const completeness = toDataQualityPage(
      "completeness",
      page([{ ...baseRecord, rule: "FILE_COLLECTION", count: 9, expectedCount: 10, result: 90 }])
    );
    const timeliness = toDataQualityPage(
      "timeliness",
      page([
        {
          ...baseRecord,
          createdTime: 1,
          startTime: 2,
          endTime: 3,
          processingTime: 4,
          endToEndTime: 5,
        },
      ])
    );
    const validity = toDataQualityPage(
      "validity",
      page([{ ...baseRecord, count: 8, expectedCount: 10, result: 80 }])
    );

    expect(completeness).toMatchObject({
      kind: "completeness",
      totalPages: 3,
      totalEntries: 21,
      entries: [{ rule: "FILE_COLLECTION", result: 90 }],
    });
    expect(timeliness).toMatchObject({
      kind: "timeliness",
      entries: [{ processingTime: 4, endToEndTime: 5 }],
    });
    expect(validity).toMatchObject({
      kind: "validity",
      entries: [{ count: 8, result: 80 }],
    });
    expect(completeness.entries[0]).not.toHaveProperty("ignored");
  });

  it("rejects the entire page when an entry has a malformed required field", () => {
    expect(() =>
      toDataQualityPage(
        "validity",
        page([{ ...baseRecord, count: "8", expectedCount: 10, result: 80 }])
      )
    ).toThrowError(DataQualityFailure);

    try {
      toDataQualityPage(
        "validity",
        page([{ ...baseRecord, count: "8", expectedCount: 10, result: 80 }])
      );
    } catch (error) {
      expect(error).toMatchObject({ kind: "contract" });
    }
  });

  it("rejects malformed pagination and region envelopes", () => {
    expect(() =>
      toDataQualityPage("completeness", {
        data: { content: [], totalPages: "3", totalElements: 0 },
      })
    ).toThrowError(DataQualityFailure);
    expect(() => toDataQualityRegions({ data: ["JAWA", null] })).toThrowError(DataQualityFailure);
  });

  it("maps region values without exposing the response envelope", () => {
    expect(toDataQualityRegions({ data: ["JAWA", "SUMATERA"], status: 200 })).toEqual([
      "JAWA",
      "SUMATERA",
    ]);
  });
});
