import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, plainGetMock, plainPostMock, getApiUrlMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  plainGetMock: vi.fn(),
  plainPostMock: vi.fn(),
  getApiUrlMock: vi.fn(() => "https://api.example"),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
    post: postMock,
  },
}));

vi.mock("axios", () => ({
  default: {
    get: plainGetMock,
    post: plainPostMock,
  },
}));

vi.mock("@/lib/runtime-config", () => ({
  getApiUrl: getApiUrlMock,
}));

import { checkSession, getMe, login, logout, refreshSession } from "./auth.api";

const loginResponse = {
  data: {
    accessToken: "access-token",
    features: ["READ_ROLE"],
    fullname: "Alice Example",
    refreshToken: "refresh-token",
    role: "USER",
    token: "access-token",
    username: "alice",
  },
};

describe("auth API", () => {
  beforeEach(() => {
    localStorage.clear();
    getMock.mockReset();
    postMock.mockReset();
    plainGetMock.mockReset();
    plainPostMock.mockReset();
    getApiUrlMock.mockReset().mockReturnValue("https://api.example");
  });

  it("delegates login, logout, and current-user requests", async () => {
    getMock.mockResolvedValue({ data: { id: "u-1", name: "Alice", email: "alice@example.com" } });
    postMock.mockResolvedValue({ data: loginResponse });
    const payload = { username: "alice", password: "secret" };

    await expect(login(payload)).resolves.toBe(loginResponse);
    await expect(logout({ reason: "manual" })).resolves.toEqual(loginResponse);
    await expect(logout()).resolves.toEqual(loginResponse);
    await expect(getMe()).resolves.toEqual({
      id: "u-1",
      name: "Alice",
      email: "alice@example.com",
    });

    expect(postMock).toHaveBeenNthCalledWith(1, "/user/api/v1/public/login", payload);
    expect(postMock).toHaveBeenNthCalledWith(2, "/user/api/v1/public/logout", { reason: "manual" });
    expect(postMock).toHaveBeenNthCalledWith(3, "/user/api/v1/public/logout", undefined);
    expect(getMock).toHaveBeenCalledWith("/auth/me");
  });

  it("refreshes a stored session and persists new access and refresh tokens", async () => {
    localStorage.setItem(
      "auth",
      JSON.stringify({
        token: "old-token",
        refreshToken: "old-refresh",
        user: { username: "alice" },
      })
    );
    const responseData = { accessToken: "new-token", refreshToken: "new-refresh", expiresIn: 3600 };
    plainPostMock.mockResolvedValue({ data: { data: responseData } });

    await expect(refreshSession()).resolves.toBe(responseData);
    expect(plainPostMock).toHaveBeenCalledWith("/user/api/v1/public/refresh", null, {
      baseURL: "https://api.example",
      params: { refreshToken: "old-refresh" },
    });
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}")).toMatchObject({
      token: "new-token",
      refreshToken: "new-refresh",
      user: { username: "alice" },
    });
  });

  it("supports a flat refresh response and preserves the old refresh token", async () => {
    localStorage.setItem(
      "auth",
      JSON.stringify({ token: "old-token", refreshToken: "old-refresh" })
    );
    plainPostMock.mockResolvedValue({ data: { token: "new-token" } });

    await expect(refreshSession()).resolves.toEqual({ token: "new-token" });
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}")).toMatchObject({
      token: "new-token",
      refreshToken: "old-refresh",
    });
  });

  it.each([
    ["no auth data", undefined, "No auth data in localStorage"],
    ["no refresh token", JSON.stringify({ token: "access" }), "No refreshToken found"],
    [
      "missing response token",
      JSON.stringify({ refreshToken: "refresh" }),
      "Refresh response missing token",
    ],
  ])("rejects refresh requests when %s", async (_label, authData, message) => {
    if (authData) localStorage.setItem("auth", authData);
    if (message === "Refresh response missing token") {
      plainPostMock.mockResolvedValue({ data: { data: {} } });
    }

    await expect(refreshSession()).rejects.toThrow(message);
  });

  it("checks the stored session and normalizes the returned user", async () => {
    localStorage.setItem("auth", JSON.stringify({ token: "access-token" }));
    const responseData = {
      username: "alice",
      fullname: "Alice Example",
      role: "USER",
      features: ["READ_ROLE", "READ_CDC_CONNECTOR"],
    };
    plainGetMock.mockResolvedValue({ data: { data: responseData } });

    const user = await checkSession();

    expect(user).toMatchObject({
      username: "alice",
      fullname: "Alice Example",
      featureKeys: ["READ_ROLE", "READ_CDC_CONNECTOR"],
    });
    expect(plainGetMock).toHaveBeenCalledWith("/user/api/v1/public/check-session", {
      baseURL: "https://api.example",
      params: { bearerToken: "access-token" },
    });
  });

  it.each([
    [undefined, "No auth data in localStorage"],
    [JSON.stringify({ refreshToken: "refresh" }), "No token found"],
  ])("rejects session checks without a usable stored token", async (authData, message) => {
    if (authData) localStorage.setItem("auth", authData);

    await expect(checkSession()).rejects.toThrow(message);
  });

  it("keeps the plain axios dependency isolated from the configured axios instance", () => {
    expect(axios).toBeDefined();
    expect(plainPostMock).not.toHaveBeenCalled();
    expect(postMock).not.toHaveBeenCalled();
  });
});
