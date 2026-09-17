import axios, { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createMetadataHttpGateway } from "./metadata.http-gateway";

function response(page: number, totalPages: number, content: Record<string, unknown>[]) {
  return {
    data: {
      data: {
        content,
        page,
        size: 10,
        totalElements: content.length,
        totalPages,
        last: page === totalPages - 1,
      },
    },
  };
}

describe("Metadata HTTP gateway", () => {
  const get = vi.fn();
  const gateway = createMetadataHttpGateway({ get });

  beforeEach(() => get.mockReset());

  it("loads every backend page and returns one grouped catalogue", async () => {
    get
      .mockResolvedValueOnce(
        response(0, 2, [
          { id: 1, group: "PM RAN", vendor: "Huawei", technology: "4G", outputField: "A" },
        ])
      )
      .mockResolvedValueOnce(
        response(1, 2, [
          { id: 2, group: "PM RAN", vendor: "Huawei", technology: "4G", outputField: "B" },
        ])
      );

    const groups = await gateway.listCatalog({ search: "huawei" });

    expect(get).toHaveBeenNthCalledWith(1, "/reference/api/v1/metadata-reference/search", {
      params: { page: 0, size: 10, keyword: "huawei" },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/reference/api/v1/metadata-reference/search", {
      params: { page: 1, size: 10, keyword: "huawei" },
    });
    expect(groups[0].rows[0]).toMatchObject({
      id: "pm-ran--huawei-4g",
      references: [{ id: "1" }, { id: "2" }],
    });
  });

  it("omits an empty keyword and translates failures", async () => {
    get.mockResolvedValueOnce(response(0, 1, []));
    await gateway.listCatalog({ search: "" });
    expect(get).toHaveBeenCalledWith("/reference/api/v1/metadata-reference/search", {
      params: { page: 0, size: 10 },
    });

    get.mockRejectedValueOnce(
      new AxiosError("forbidden", "403", undefined, undefined, {
        data: undefined,
        status: 403,
        statusText: "Forbidden",
        headers: {},
        config: { headers: new axios.AxiosHeaders() },
      })
    );
    await expect(gateway.listCatalog({ search: "" })).rejects.toMatchObject({ kind: "forbidden" });

    get.mockRejectedValueOnce(new Error("offline"));
    await expect(gateway.listCatalog({ search: "" })).rejects.toMatchObject({ kind: "transient" });
  });
});
