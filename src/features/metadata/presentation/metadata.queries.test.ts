import { describe, expect, it, vi } from "vitest";

import { MetadataFailure } from "../application/metadata.failure";
import type { MetadataGateway } from "../application/metadata.gateway";
import { createMetadataQueries, metadataKeys } from "./metadata.queries";

describe("Metadata query adapter", () => {
  it("uses the injected catalogue interface and a stable key", async () => {
    const listCatalog = vi.fn().mockResolvedValue([]);
    const gateway: MetadataGateway = { listCatalog };
    const query = { search: "huawei" };
    const options = createMetadataQueries(gateway).catalog(query);

    expect(options.queryKey).toEqual(metadataKeys.catalog(query));
    await expect(options.queryFn?.({} as never)).resolves.toEqual([]);
    expect(listCatalog).toHaveBeenCalledWith(query);
  });

  it("retries only the first transient failure", () => {
    const gateway: MetadataGateway = { listCatalog: vi.fn() };
    const retry = createMetadataQueries(gateway).catalog({ search: "" }).retry;
    if (typeof retry !== "function") throw new Error("Metadata retry policy is missing");

    expect(retry(0, new MetadataFailure("transient", "offline"))).toBe(true);
    expect(retry(1, new MetadataFailure("transient", "offline"))).toBe(false);
    expect(retry(0, new MetadataFailure("contract", "bad"))).toBe(false);
    expect(retry(0, new MetadataFailure("forbidden", "no"))).toBe(false);
  });
});
