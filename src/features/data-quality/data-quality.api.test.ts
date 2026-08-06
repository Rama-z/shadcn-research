import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
  },
}));

import { getDataQuality, getRegions } from "./data-quality.api";

describe("data-quality API", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("lowercases the tab and removes undefined query parameters", async () => {
    const response = {
      status: "success",
      data: { content: [], totalElements: 0 },
    };
    getMock.mockResolvedValue({ data: response });

    await expect(
      getDataQuality("validity", {
        page: 1,
        size: undefined,
        search: undefined,
        region: ["JAWA"],
      })
    ).resolves.toBe(response);

    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v1/validity", {
      params: { page: 1, region: ["JAWA"] },
    });
  });

  it("supports requests without query parameters", async () => {
    const response = { status: "success", data: { content: [] } };
    getMock.mockResolvedValue({ data: response });

    await expect(getDataQuality("timeliness")).resolves.toBe(response);
    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v1/timeliness", {
      params: undefined,
    });
  });

  it("fetches available regions", async () => {
    const response = { status: 200, data: ["JAWA", "SUMATERA"] };
    getMock.mockResolvedValue({ data: response });

    await expect(getRegions()).resolves.toBe(response);
    expect(getMock).toHaveBeenCalledWith("/data-quality/api/v1/filter/region");
  });
});
