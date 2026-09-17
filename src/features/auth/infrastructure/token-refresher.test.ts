import { describe, expect, it, vi } from "vitest";

import type { SessionRepository } from "../application/session.repository";
import { createTokenRefresher } from "./token-refresher";

describe("Auth token refresher", () => {
  it("shares one refresh request across concurrent callers and updates canonical storage", async () => {
    const repository: SessionRepository = {
      load: vi.fn().mockReturnValue({
        accessToken: "expired",
        refreshToken: "old-refresh",
        principal: { username: "alice", featureKeys: ["READ_ACTIVITY"] },
      }),
      save: vi.fn(),
      clear: vi.fn(),
    };
    const post = vi.fn().mockResolvedValue({
      data: { data: { accessToken: "fresh", refreshToken: "fresh-refresh" } },
    });
    const refresh = createTokenRefresher({ repository, client: { post } });

    const [first, second] = await Promise.all([refresh(), refresh()]);

    expect(first).toEqual({ accessToken: "fresh", refreshToken: "fresh-refresh" });
    expect(second).toEqual(first);
    expect(post).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith("/user/api/v1/public/refresh", null, {
      params: { refreshToken: "old-refresh" },
      withCredentials: true,
    });
    expect(repository.save).toHaveBeenCalledWith({
      accessToken: "fresh",
      refreshToken: "fresh-refresh",
      principal: { username: "alice", featureKeys: ["READ_ACTIVITY"] },
    });
  });

  it("resets the single-flight lock after a failed refresh", async () => {
    const repository: SessionRepository = {
      load: vi.fn().mockReturnValue({ accessToken: "expired", refreshToken: "refresh" }),
      save: vi.fn(),
      clear: vi.fn(),
    };
    const post = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ data: { accessToken: "fresh" } });
    const refresh = createTokenRefresher({ repository, client: { post } });

    await expect(refresh()).rejects.toThrow("offline");
    await expect(refresh()).resolves.toEqual({
      accessToken: "fresh",
      refreshToken: "refresh",
    });
    expect(post).toHaveBeenCalledTimes(2);
  });
});
