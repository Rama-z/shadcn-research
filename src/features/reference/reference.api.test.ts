import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
  },
}));

import {
  getCmZteData,
  getCmZteFilterPage,
  getICamData,
  getReference2GFilter,
  getReference2GFilters,
  getReference2GSiteIdFilter,
  getReferenceFilter,
  getReferenceFilterPage,
  getReferenceFilters,
  referenceFilterConfig,
} from "./reference.api";

const tableParams = {
  page: 2,
  size: 25,
  smartSearch: "orders",
  sortBy: "siteId",
  sortDir: "desc",
  minTimestamp: 100,
  maxTimestamp: 200,
};

const tableResponse = { status: "success", data: { content: [], totalElements: 0 } };
const filterData = {
  content: ["one", "two"],
  last: false,
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

describe("reference API", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("exposes network filter endpoint mappings", () => {
    expect(referenceFilterConfig.getEndpoint("2g", "siteId")).toBe("/reference/api/v1/2g/site-id");
    expect(referenceFilterConfig.getEndpoint("5g", "gnodebId")).toBe(
      "/reference/api/v1/5g/gnodeb-id"
    );
  });

  it("maps iCAM table parameters and removes empty values", async () => {
    getMock.mockResolvedValue({ data: tableResponse });

    await expect(getICamData("4G", tableParams)).resolves.toBe(tableResponse);
    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/4g/search", {
      params: {
        keyword: "orders",
        date: 200,
        page: 2,
        size: 25,
        sort: "siteId,DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
      },
    });
  });

  it("maps CM-ZTE table parameters to its search endpoint", async () => {
    getMock.mockResolvedValue({ data: tableResponse });

    await expect(getCmZteData(tableParams)).resolves.toBe(tableResponse);
    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/cm-zte/search", {
      params: {
        keyword: "orders",
        date: 200,
        page: 2,
        size: 25,
        sort: "siteId,DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
      },
    });
  });

  it("uses defaults for paginated CM-ZTE and reference filters", async () => {
    getMock.mockResolvedValue({ data: { data: filterData } });

    await getCmZteFilterPage({ key: "cellIdentity" });
    await getReferenceFilterPage({ key: "siteId", network: "2g" });

    expect(getMock).toHaveBeenNthCalledWith(1, "/reference/api/v1/cm-zte/cell-identity", {
      params: { keyword: "", page: 0, size: 20 },
    });
    expect(getMock).toHaveBeenNthCalledWith(2, "/reference/api/v1/2g/site-id", {
      params: { keyword: "", page: 0, size: 20 },
    });
  });

  it("fetches one filter with caller-provided pagination", async () => {
    getMock.mockResolvedValue({ data: { data: filterData } });

    await expect(
      getReferenceFilter({
        key: "enodebId",
        network: "4g",
        params: { keyword: "enb", page: 3, size: 50 },
      })
    ).resolves.toEqual({ data: filterData });

    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/4g/enodeb-id", {
      params: { keyword: "enb", page: 3, size: 50 },
    });
  });

  it("fetches multiple network filters and honors exclusions", async () => {
    getMock.mockResolvedValue({ data: { data: filterData } });

    await expect(
      getReferenceFilters({ network: "4g", exclude: ["ci"], params: { keyword: "x" } })
    ).resolves.toEqual({
      enodebId: filterData,
      neid: filterData,
    });

    expect(getMock).toHaveBeenCalledTimes(2);
    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/4g/enodeb-id", {
      params: { keyword: "x", page: 0, size: 20 },
    });
    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/4g/ne-id", {
      params: { keyword: "x", page: 0, size: 20 },
    });
  });

  it("provides the 2G convenience filter helpers", async () => {
    getMock.mockResolvedValue({ data: { data: filterData } });

    await expect(getReference2GFilter("lac")).resolves.toEqual({ data: filterData });
    await expect(getReference2GFilters({ keyword: "site" })).resolves.toEqual({
      neid: filterData,
      lac: filterData,
      ci: filterData,
    });
    await getReference2GSiteIdFilter({ page: 2, search: "abc", size: 10 });

    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/2g/lac", {
      params: { keyword: "", page: 0, size: 20 },
    });
    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/2g/site-id", {
      params: { keyword: "abc", page: 2, size: 10 },
    });
  });
});
