import { describe, expect, it, vi } from "vitest";

import { createDataQualityApi, toDataQualityApiParams } from "./data-quality.api";

describe("Data Quality API", () => {
  it("maps the typed query to the existing backend wire contract", async () => {
    const get = vi.fn().mockResolvedValue({ data: { data: { content: [] } } });
    const api = createDataQualityApi({ get });

    await api.list({
      kind: "completeness",
      pageIndex: 2,
      pageSize: 25,
      search: "late",
      sort: { field: "timestamp", direction: "desc" },
      fromTimestamp: 100,
      toTimestamp: 200,
      filters: { region: ["JAWA", "BALI"], rule: ["FILE_COLLECTION"] },
    });

    expect(get).toHaveBeenCalledWith("/data-quality/api/v1/completeness", {
      params: {
        page: 2,
        size: 25,
        smartSearch: "late",
        sortBy: "timestamp",
        sortDir: "DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
        region: "JAWA,BALI",
        rule: "FILE_COLLECTION",
      },
    });
  });

  it("preserves empty search and sort parameters", () => {
    expect(
      toDataQualityApiParams({
        kind: "validity",
        pageIndex: 0,
        pageSize: 10,
        search: "",
        filters: {},
      })
    ).toEqual({ page: 0, size: 10, smartSearch: "", sortBy: "", sortDir: "" });
  });

  it("calls the region endpoint without exposing transport details", async () => {
    const get = vi.fn().mockResolvedValue({ data: { data: ["JAWA"] } });
    const api = createDataQualityApi({ get });

    await expect(api.listRegions()).resolves.toEqual({ data: ["JAWA"] });
    expect(get).toHaveBeenCalledWith("/data-quality/api/v1/filter/region");
  });
});
