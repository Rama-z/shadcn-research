import { describe, expect, it, vi } from "vitest";

import { createActivityLogHttpGateway } from "./activity-log.http-gateway";

describe("Activity Log HTTP gateway", () => {
  it("maps the application query to the backend request contract", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        data: {
          content: [],
          totalPages: 0,
          totalElements: 0,
          number: 0,
          numberOfElements: 0,
          size: 20,
          pageable: {
            offset: 0,
            pageNumber: 0,
            pageSize: 20,
            paged: true,
            sort: { empty: false, sorted: true, unsorted: false },
          },
          sort: { empty: false, sorted: true, unsorted: false },
        },
        status: 200,
        message: null,
      },
    });
    const gateway = createActivityLogHttpGateway({ get });

    await gateway.list({
      pageIndex: 0,
      pageSize: 20,
      search: "alice",
      sort: { field: "occurredAt", direction: "desc" },
      fromTimestamp: 1_789_000_000_000,
      toTimestamp: 1_789_086_400_000,
    });

    expect(get).toHaveBeenCalledWith("/user/api/activities", {
      params: {
        pageNumber: 0,
        pageSize: 20,
        smartSearch: "alice",
        sortBy: "activityDate",
        sortDirection: "DESC",
        startTimestamp: 1_789_000_000_000,
        endTimestamp: 1_789_086_400_000,
      },
    });
  });

  it("omits absent optional parameters and preserves zero timestamps", async () => {
    const get = vi.fn().mockResolvedValue({
      data: { data: { content: [], totalPages: 0, totalElements: 0 } },
    });
    const gateway = createActivityLogHttpGateway({ get });

    await gateway.list({ pageIndex: 0, pageSize: 10, search: "", fromTimestamp: 0 });

    expect(get).toHaveBeenCalledWith("/user/api/activities", {
      params: { pageNumber: 0, pageSize: 10, startTimestamp: 0 },
    });
  });

  it("propagates transport failures unchanged", async () => {
    const failure = new Error("network unavailable");
    const gateway = createActivityLogHttpGateway({ get: vi.fn().mockRejectedValue(failure) });

    await expect(gateway.list({ pageIndex: 0, pageSize: 10 })).rejects.toBe(failure);
  });
});
