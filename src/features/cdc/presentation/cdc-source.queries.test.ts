import { describe, expect, it, vi } from "vitest";

const { loadDraftMock } = vi.hoisted(() => ({ loadDraftMock: vi.fn() }));

vi.mock("../composition", () => ({
  cdcSourceCommands: { loadDraft: loadDraftMock },
}));

import { cdcSourceQueries } from "./cdc-source.queries";

describe("CDC source queries", () => {
  it("uses the canonical config key and forwards query cancellation", async () => {
    loadDraftMock.mockResolvedValue({
      name: "orders-source",
      databaseType: "POSTGRESQL",
      settings: {},
    });
    const query = cdcSourceQueries.draft(" orders-source ");
    const controller = new AbortController();

    expect(query.queryKey).toEqual(["cdc", "source-draft", "orders-source"]);
    if (!query.queryFn) throw new Error("CDC source draft query function is missing");
    await query.queryFn({ signal: controller.signal } as Parameters<typeof query.queryFn>[0]);
    expect(loadDraftMock).toHaveBeenCalledWith("orders-source", controller.signal);
    expect(query.staleTime).toBe(0);
    expect(query.refetchOnMount).toBe("always");
  });
});
