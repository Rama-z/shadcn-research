import { describe, expect, it } from "vitest";

import { DataQualityFailure } from "../../application/errors/data-quality.failure";
import { toDataQualityPage, toDataQualityRegions } from "./data-quality.adapter";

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

describe("Data Quality adapter", () => {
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

  it("normalizes nullish text and numeric values without converting zero", () => {
    const completeness = toDataQualityPage(
      "completeness",
      page([
        {
          ...baseRecord,
          timestamp: null,
          filename: null,
          ipSource: undefined,
          region: null,
          rule: undefined,
          count: null,
          expectedCount: undefined,
          result: 0,
        },
      ])
    );
    expect(completeness.entries[0]).toMatchObject({
      timestamp: null,
      filename: "",
      ipSource: "",
      region: "",
      rule: "",
      count: null,
      expectedCount: null,
      result: 0,
    });

    const timeliness = toDataQualityPage(
      "timeliness",
      page([
        {
          ...baseRecord,
          ipSource: null,
          createdTime: null,
          startTime: undefined,
          endTime: 0,
          processingTime: null,
          endToEndTime: undefined,
        },
      ])
    );
    expect(timeliness.entries[0]).toMatchObject({
      ipSource: "",
      createdTime: null,
      startTime: null,
      endTime: 0,
      processingTime: null,
      endToEndTime: null,
    });
  });

  it("rejects malformed pagination and region envelopes", () => {
    expect(() =>
      toDataQualityPage("completeness", {
        data: { content: [], totalPages: "3", totalElements: 0 },
      })
    ).toThrowError(DataQualityFailure);
    expect(() => toDataQualityRegions({ data: ["JAWA", 42] })).toThrowError(DataQualityFailure);
  });

  it("maps region values without exposing the response envelope", () => {
    expect(
      toDataQualityRegions({ data: ["JAWA", null, "", undefined, "SUMATERA"], status: 200 })
    ).toEqual(["JAWA", "SUMATERA"]);
  });
});
