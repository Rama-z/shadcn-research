import { describe, expect, it } from "vitest";

import { toReferenceListQuery } from "./reference-table-query";

describe("Reference table query adapter", () => {
  it("translates shared table state into the typed application query", () => {
    expect(
      toReferenceListQuery({
        page: 2,
        size: 25,
        smartSearch: "site",
        sortBy: "siteId",
        sortDir: "DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
        vendor: "ZTE",
        siteId: "A,B",
      } as never)
    ).toEqual({
      pageIndex: 2,
      pageSize: 25,
      search: "site",
      sort: { field: "siteId", direction: "desc" },
      fromTimestamp: 100,
      toTimestamp: 200,
      filters: { vendor: "ZTE", siteId: "A,B" },
    });
  });
});
