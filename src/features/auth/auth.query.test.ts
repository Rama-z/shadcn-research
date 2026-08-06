import { describe, expect, it, vi } from "vitest";

const { getMeMock } = vi.hoisted(() => ({
  getMeMock: vi.fn(),
}));

vi.mock("./auth.api", () => ({
  getMe: getMeMock,
}));

import { authKeys, meQueryOptions } from "./auth.query";

describe("auth query options", () => {
  it("defines the current-user key and a non-retrying query", async () => {
    getMeMock.mockResolvedValue({ id: "u-1" });

    expect(authKeys.me).toEqual(["auth", "me"]);
    expect(meQueryOptions.queryKey).toEqual(["auth", "me"]);
    expect(meQueryOptions.retry).toBe(false);

    if (!meQueryOptions.queryFn) throw new Error("Current-user query function is missing");
    await meQueryOptions.queryFn({} as Parameters<typeof meQueryOptions.queryFn>[0]);

    expect(getMeMock).toHaveBeenCalledOnce();
  });
});
