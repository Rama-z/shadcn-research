import { describe, expect, it, vi } from "vitest";

import type { ReferenceRepository } from "../../domain/repositories/reference.repository";
import { ReferenceFailure } from "../errors/reference.failure";
import {
  createReferenceQueries,
  preserveSameNetworkData,
  shouldRetryReferenceQuery,
} from "./reference.queries";

const repository: ReferenceRepository = {
  listNetwork: vi.fn(),
  listCmZte: vi.fn(),
  listNetworkFilter: vi.fn(),
  listCmZteFilter: vi.fn(),
};

describe("Reference application queries", () => {
  it("keeps placeholder rows only for the same network", () => {
    const previous = { network: "2g" as const, entries: [], totalPages: 1, totalEntries: 0 };
    expect(preserveSameNetworkData(previous, "2g")).toBe(previous);
    expect(preserveSameNetworkData(previous, "4g")).toBeUndefined();
  });

  it("calculates the next infinite-filter page", () => {
    const options = createReferenceQueries(repository).networkFilter({
      network: "2g",
      key: "siteId",
      search: "SITE",
    });
    expect(options.getNextPageParam({ pageIndex: 0, totalPages: 2 })).toBe(1);
    expect(options.getNextPageParam({ pageIndex: 1, totalPages: 2 })).toBeUndefined();
  });

  it("retries once only for transient failures", () => {
    expect(shouldRetryReferenceQuery(0, new ReferenceFailure("transient", "offline"))).toBe(true);
    expect(shouldRetryReferenceQuery(1, new ReferenceFailure("transient", "offline"))).toBe(false);
    expect(shouldRetryReferenceQuery(0, new ReferenceFailure("contract", "bad"))).toBe(false);
  });
});
