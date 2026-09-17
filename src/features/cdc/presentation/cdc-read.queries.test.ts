import { describe, expect, it, vi } from "vitest";

import type { CdcReadGateway } from "../application/cdc-read.gateway";
import { CdcReadFailure } from "../application/cdc-read.failure";
import { createCdcReadQueries, shouldRetryCdcReadQuery } from "./cdc-read.queries";

describe("CDC read queries", () => {
  it("calls the read gateway through stable canonical keys", async () => {
    const gateway: CdcReadGateway = {
      listRelationships: vi.fn().mockResolvedValue([]),
      getLineage: vi.fn().mockResolvedValue({}),
    };
    const queries = createCdcReadQueries(gateway);
    const list = queries.relationships();
    const detail = queries.lineage({
      connector: " source-one ",
      connectUrl: "  http://connect  ",
    });

    if (!list.queryFn || !detail.queryFn) throw new Error("CDC query function is missing");
    await list.queryFn({} as Parameters<typeof list.queryFn>[0]);
    await detail.queryFn({} as Parameters<typeof detail.queryFn>[0]);

    expect(list.queryKey).toEqual(["cdc", "connectors"]);
    expect(detail.queryKey).toEqual(["cdc", "connector-details", "source-one", "http://connect"]);
    expect(gateway.listRelationships).toHaveBeenCalledOnce();
    expect(gateway.getLineage).toHaveBeenCalledWith({
      connector: "source-one",
      connectUrl: "http://connect",
    });
  });

  it("retries only the first transient failure", () => {
    expect(shouldRetryCdcReadQuery(0, new CdcReadFailure("transient", "retry"))).toBe(true);
    expect(shouldRetryCdcReadQuery(1, new CdcReadFailure("transient", "stop"))).toBe(false);
    expect(shouldRetryCdcReadQuery(0, new CdcReadFailure("contract", "stop"))).toBe(false);
    expect(shouldRetryCdcReadQuery(0, new CdcReadFailure("forbidden", "stop"))).toBe(false);
    expect(shouldRetryCdcReadQuery(0, new Error("unknown"))).toBe(false);
  });
});
