import { describe, expect, it, vi } from "vitest";

import { createReferenceHttpGateway, toReferenceApiParams } from "./reference.http-gateway";

const emptyPage = { data: { content: [], totalPages: 0, totalElements: 0 } };
const filterPage = { data: { content: ["one"], page: 0, totalPages: 1, totalElements: 1 } };

describe("Reference HTTP gateway", () => {
  it("maps typed table queries to the existing search wire contract", async () => {
    const get = vi.fn().mockResolvedValue({ data: emptyPage });
    const gateway = createReferenceHttpGateway({ get });
    const query = {
      pageIndex: 2,
      pageSize: 25,
      search: "orders",
      sort: { field: "siteId", direction: "desc" as const },
      fromTimestamp: 100,
      toTimestamp: 200,
      filters: { vendor: "ZTE" },
    };

    await gateway.listNetwork("4g", query);
    await gateway.listCmZte(query);

    const params = {
      keyword: "orders",
      date: 200,
      page: 2,
      size: 25,
      sort: "siteId,DESC",
      minTimestamp: 100,
      maxTimestamp: 200,
      vendor: "ZTE",
    };
    expect(get).toHaveBeenNthCalledWith(1, "/reference/api/v1/4g/search", { params });
    expect(get).toHaveBeenNthCalledWith(2, "/reference/api/v1/cm-zte/search", { params });
  });

  it("hides network and CM-ZTE filter endpoint suffixes", async () => {
    const get = vi.fn().mockResolvedValue({ data: filterPage });
    const gateway = createReferenceHttpGateway({ get });
    const query = { pageIndex: 3, pageSize: 50, search: "node" };

    await gateway.listNetworkFilter("5g", "gnodebId", query);
    await gateway.listCmZteFilter("ggsmCell", query);

    expect(get).toHaveBeenNthCalledWith(1, "/reference/api/v1/5g/gnodeb-id", {
      params: { keyword: "node", page: 3, size: 50 },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/reference/api/v1/cm-zte/ggsn-cell", {
      params: { keyword: "node", page: 3, size: 50 },
    });
  });

  it("omits optional date and sort parameters", () => {
    expect(toReferenceApiParams({ pageIndex: 0, pageSize: 10, search: "", filters: {} })).toEqual({
      keyword: "",
      page: 0,
      size: 10,
    });
  });
});
