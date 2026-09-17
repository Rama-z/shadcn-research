import { describe, expect, it } from "vitest";

import { toDataQualityListQuery } from "./use-data-quality-table";

describe("Data Quality table query mapping", () => {
  it("maps shared table state into a typed application query", () => {
    expect(
      toDataQualityListQuery("completeness", {
        page: 2,
        size: 25,
        smartSearch: "late",
        sortBy: "timestamp",
        sortDir: "DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
        region: "JAWA,BALI",
        rule: "FILE_COLLECTION",
      })
    ).toEqual({
      kind: "completeness",
      pageIndex: 2,
      pageSize: 25,
      search: "late",
      sort: { field: "timestamp", direction: "desc" },
      fromTimestamp: 100,
      toTimestamp: 200,
      filters: { region: ["JAWA", "BALI"], rule: ["FILE_COLLECTION"] },
    });
  });

  it("does not leak the completeness-only rule filter to other kinds", () => {
    expect(
      toDataQualityListQuery("timeliness", {
        page: 0,
        size: 10,
        smartSearch: "",
        sortBy: "unknown",
        sortDir: "ASC",
        rule: "FILE_COLLECTION",
      })
    ).toEqual({
      kind: "timeliness",
      pageIndex: 0,
      pageSize: 10,
      search: "",
      filters: {},
    });
  });
});
