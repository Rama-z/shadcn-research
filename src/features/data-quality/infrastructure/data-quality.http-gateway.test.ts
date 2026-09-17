import axios, { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDataQualityHttpGateway, toDataQualityApiParams } from "./data-quality.http-gateway";

const validPage = {
  data: {
    content: [
      {
        id: 1,
        timestamp: 100,
        filename: null,
        ipSource: null,
        region: "JAWA",
        vendor: "HUAWEI",
        category: "HOURLY",
        neType: "PM_RAN",
        rule: "FILE_COLLECTION",
        count: 9,
        expectedCount: 10,
        result: 90,
      },
    ],
    totalPages: 1,
    totalElements: 1,
  },
};

describe("Data Quality HTTP gateway", () => {
  const get = vi.fn();
  const gateway = createDataQualityHttpGateway({ get });

  beforeEach(() => get.mockReset());

  it("maps the typed query to the existing backend wire contract", async () => {
    get.mockResolvedValue({ data: validPage });

    await gateway.list({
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

  it("maps the region endpoint to a plain list", async () => {
    get.mockResolvedValue({ data: { data: ["JAWA", "SUMATERA"] } });

    await expect(gateway.listRegions()).resolves.toEqual(["JAWA", "SUMATERA"]);
    expect(get).toHaveBeenCalledWith("/data-quality/api/v1/filter/region");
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

    await expect(gateway.listRegions()).rejects.toMatchObject({ kind: "forbidden" });

    get.mockRejectedValueOnce(new Error("offline"));
    await expect(gateway.listRegions()).rejects.toMatchObject({ kind: "transient" });
  });
});
