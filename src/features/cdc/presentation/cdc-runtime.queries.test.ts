import { describe, expect, it, vi } from "vitest";

import type { CdcRuntimeStatusGateway } from "../application/cdc-runtime.gateway";
import { CdcRuntimeFailure } from "../application/cdc-runtime.failure";
import { createCdcRuntimeQueries, shouldRetryCdcRuntimeQuery } from "./cdc-runtime.queries";

describe("CDC runtime queries", () => {
  it("uses one canonical target for the cache key and gateway call", async () => {
    const gateway: CdcRuntimeStatusGateway = { getStatus: vi.fn().mockResolvedValue({}) };
    const query = createCdcRuntimeQueries(gateway).status({
      name: " source-one ",
      connectUrl: " http://connect:8083 ",
    });

    if (!query.queryFn) throw new Error("CDC runtime query function is missing");
    await query.queryFn({} as Parameters<typeof query.queryFn>[0]);

    expect(query.queryKey).toEqual([
      "cdc",
      "connector-status",
      "source-one",
      "http://connect:8083",
    ]);
    expect(gateway.getStatus).toHaveBeenCalledWith({
      name: "source-one",
      connectUrl: "http://connect:8083",
    });
    expect(query.staleTime).toBe(0);
  });

  it("retries only the first transient runtime failure", () => {
    expect(shouldRetryCdcRuntimeQuery(0, new CdcRuntimeFailure("transient", "retry"))).toBe(true);
    expect(shouldRetryCdcRuntimeQuery(1, new CdcRuntimeFailure("transient", "stop"))).toBe(false);
    expect(shouldRetryCdcRuntimeQuery(0, new CdcRuntimeFailure("contract", "stop"))).toBe(false);
    expect(shouldRetryCdcRuntimeQuery(0, new Error("unknown"))).toBe(false);
  });
});
