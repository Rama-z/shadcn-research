import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
  },
}));

import { getMetadataData } from "./metadata.api";

const tableParams = {
  page: 2,
  size: 25,
  smartSearch: "huawei",
  sortBy: "model",
  sortDir: "desc",
  minTimestamp: 100,
  maxTimestamp: 200,
};

describe("metadata API", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("maps table parameters to the metadata search endpoint", async () => {
    const response = {
      data: {
        content: [],
        page: 0,
        size: 100,
        totalElements: 0,
        totalPages: 0,
        last: true,
      },
      meta: { timestamp: "2026-09-01T07:12:17.900088719Z", requestId: "req-1" },
    };
    getMock.mockResolvedValue({ data: response });

    await expect(getMetadataData(tableParams)).resolves.toBe(response);

    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: {
        keyword: "huawei",
        date: 200,
        page: 2,
        size: 25,
        sort: "model,DESC",
        minTimestamp: 100,
        maxTimestamp: 200,
      },
    });
  });

  it("supports requests without query parameters", async () => {
    const response = {
      data: {
        content: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
        last: true,
      },
      meta: { timestamp: "2026-09-01T07:12:17.900088719Z", requestId: "req-2" },
    };
    getMock.mockResolvedValue({ data: response });

    await expect(getMetadataData()).resolves.toBe(response);

    expect(getMock).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: undefined,
    });
  });
});
