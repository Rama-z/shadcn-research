import { describe, expect, it, vi } from "vitest";

import { ReferenceFailure } from "../../application/errors/reference.failure";
import type { ReferenceApi } from "../api/reference.api";
import { ReferenceHttpRepository } from "./reference-http.repository";

const query = { pageIndex: 0, pageSize: 10, search: "", filters: {} };

function createApi(overrides: Partial<ReferenceApi> = {}): ReferenceApi {
  return {
    listNetwork: vi.fn(),
    listCmZte: vi.fn(),
    listNetworkFilter: vi.fn(),
    listCmZteFilter: vi.fn(),
    ...overrides,
  };
}

describe("Reference HTTP repository", () => {
  it("returns domain records instead of the raw API envelope", async () => {
    const api = createApi({
      listNetwork: vi.fn().mockResolvedValue({
        data: {
          content: [
            {
              id: 1,
              date: "2026-09-17",
              vendor: "ZTE",
              cellName: "CELL-1",
              siteId: "SITE-1",
              siteName: "Site One",
              bscName: "BSC-1",
              lac: "10",
              ci: "20",
              neId: "NE-1",
              cellNameAlias: "Alias",
              updatedAt: "2026-09-17T00:00:00Z",
              meid: "ME-1",
            },
          ],
          totalPages: 1,
          totalElements: 1,
        },
      }),
    });

    const result = await new ReferenceHttpRepository(api).listNetwork("2g", query);

    expect(result.network).toBe("2g");
    expect(result.entries[0]).toMatchObject({ id: 1, siteId: "SITE-1" });
  });

  it("normalizes unknown transport errors as transient failures", async () => {
    const api = createApi({ listCmZte: vi.fn().mockRejectedValue(new Error("offline")) });

    await expect(new ReferenceHttpRepository(api).listCmZte(query)).rejects.toEqual(
      expect.objectContaining<Partial<ReferenceFailure>>({ kind: "transient" })
    );
  });
});
