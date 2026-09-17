import { describe, expect, it, vi } from "vitest";

import { createAuthHttpGateway } from "./auth.http-gateway";

const principalResponse = {
  data: {
    username: "alice",
    fullname: "Alice",
    role: "Operator",
    features: ["READ_ACTIVITY"],
  },
};

describe("Auth HTTP gateway", () => {
  it("refreshes one unauthorized check-session request and retries with the fresh token", async () => {
    const get = vi
      .fn()
      .mockRejectedValueOnce({ response: { status: 401 } })
      .mockResolvedValueOnce({ data: principalResponse });
    const refresh = vi.fn().mockResolvedValue({ accessToken: "fresh-token" });
    const gateway = createAuthHttpGateway({
      client: { get, post: vi.fn() },
      refresh,
    });

    await expect(gateway.checkSession("expired-token")).resolves.toEqual({
      username: "alice",
      fullname: "Alice",
      fullName: "Alice",
      role: "Operator",
      featureKeys: ["READ_ACTIVITY"],
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(get).toHaveBeenNthCalledWith(1, "/user/api/v1/public/check-session", {
      params: { bearerToken: "expired-token" },
      withCredentials: true,
    });
    expect(get).toHaveBeenNthCalledWith(2, "/user/api/v1/public/check-session", {
      params: { bearerToken: "fresh-token" },
      withCredentials: true,
    });
  });

  it("classifies a terminal refresh failure separately from a transient check failure", async () => {
    const terminalGateway = createAuthHttpGateway({
      client: {
        get: vi.fn().mockRejectedValue({ response: { status: 401 } }),
        post: vi.fn(),
      },
      refresh: vi.fn().mockRejectedValue(new Error("refresh rejected")),
    });
    await expect(terminalGateway.checkSession("expired")).rejects.toMatchObject({
      kind: "terminal",
    });

    const transientGateway = createAuthHttpGateway({
      client: {
        get: vi.fn().mockRejectedValue({ response: { status: 503 } }),
        post: vi.fn(),
      },
      refresh: vi.fn(),
    });
    await expect(transientGateway.checkSession("access")).rejects.toMatchObject({
      kind: "transient",
    });
  });
});
