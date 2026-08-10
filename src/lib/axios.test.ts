import { beforeEach, describe, expect, it, vi } from "vitest";

type RequestConfig = {
  url?: string;
  headers: Record<string, string>;
  _isRetry?: boolean;
};

const { createMock, instanceMock, requestUseMock, responseUseMock, plainPostMock, getApiUrlMock } =
  vi.hoisted(() => {
    const requestUseMock = vi.fn();
    const responseUseMock = vi.fn();
    const instanceMock = Object.assign(vi.fn(), {
      interceptors: {
        request: { use: requestUseMock },
        response: { use: responseUseMock },
      },
    });

    return {
      createMock: vi.fn(() => instanceMock),
      instanceMock,
      requestUseMock,
      responseUseMock,
      plainPostMock: vi.fn(),
      getApiUrlMock: vi.fn(() => "https://api.example"),
    };
  });

vi.mock("axios", () => ({
  default: {
    create: createMock,
    post: plainPostMock,
  },
}));

vi.mock("@/lib/runtime-config", () => ({
  getApiUrl: getApiUrlMock,
}));

import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";
import { createAxios } from "./axios";

createAxios("https://interceptor.test");

function getRequestInterceptor() {
  return requestUseMock.mock.calls[0]?.[0] as (
    config: RequestConfig
  ) => RequestConfig | Promise<RequestConfig>;
}

function getResponseInterceptor() {
  return responseUseMock.mock.calls[0]?.[1] as (error: unknown) => Promise<unknown>;
}

beforeEach(() => {
  localStorage.clear();
  plainPostMock.mockReset();
  instanceMock.mockReset();
});

describe("Axios authentication interceptors", () => {
  it("injects bearer tokens and allows public requests without authentication", async () => {
    const requestInterceptor = getRequestInterceptor();
    const publicConfig = { url: "/user/api/v1/public/login", headers: {} };
    const privateConfig = { url: "/users", headers: {} };

    expect(requestInterceptor(publicConfig)).toBe(publicConfig);
    await expect(requestInterceptor(privateConfig)).rejects.toThrow(
      "No auth string found in local storage. Request prevented."
    );

    localStorage.setItem("auth", JSON.stringify({ token: "access-token" }));
    const authenticatedConfig: RequestConfig = { url: "/users", headers: {} };
    expect(requestInterceptor(authenticatedConfig)).toBe(authenticatedConfig);
    expect(authenticatedConfig.headers.Authorization).toBe("Bearer access-token");
  });

  it("rejects malformed or tokenless private requests and cleans malformed storage", async () => {
    const requestInterceptor = getRequestInterceptor();

    localStorage.setItem("auth", JSON.stringify({ refreshToken: "refresh" }));
    await expect(requestInterceptor({ url: "/users", headers: {} })).rejects.toThrow(
      "No auth token found. Request prevented."
    );

    localStorage.setItem("auth", "invalid-json");
    await expect(requestInterceptor({ url: "/users", headers: {} })).rejects.toThrow(
      "Invalid auth data. Request prevented."
    );
    expect(localStorage.getItem("auth")).toBeNull();

    const publicConfig = { url: "/public/health", headers: {} };
    expect(requestInterceptor(publicConfig)).toBe(publicConfig);
  });

  it("returns normalized custom errors for non-auth failures", async () => {
    const responseInterceptor = getResponseInterceptor();
    const error = {
      response: {
        status: 500,
        data: { message: "Service unavailable", errors: ["backend"] },
      },
      message: "Request failed",
    };

    await expect(responseInterceptor(error)).rejects.toMatchObject({
      message: "Service unavailable",
      statusCode: 500,
      errors: ["backend"],
    });
  });

  it("rejects a 401 immediately when there is no refresh token", async () => {
    const responseInterceptor = getResponseInterceptor();
    const error = {
      config: { url: "/users", headers: {} },
      response: { status: 401 },
      message: "Unauthorized",
    };
    localStorage.setItem("auth", JSON.stringify({ token: "expired" }));
    plainPostMock.mockRejectedValueOnce(new Error("No cookie session"));

    await expect(responseInterceptor(error)).rejects.toBe(error);
    expect(plainPostMock).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN, null, {
      baseURL: "https://api.example",
      withCredentials: true,
    });
  });

  it("refreshes a 401 request, updates storage, and retries the original request", async () => {
    const responseInterceptor = getResponseInterceptor();
    const originalRequest: RequestConfig = {
      url: "/check-session?bearerToken=expired",
      headers: {},
    };
    const error = { config: originalRequest, response: { status: 401 }, message: "Unauthorized" };
    localStorage.setItem("auth", JSON.stringify({ token: "expired", refreshToken: "refresh" }));
    plainPostMock.mockResolvedValue({
      data: { data: { accessToken: "fresh-token", refreshToken: "fresh-refresh" } },
    });
    instanceMock.mockResolvedValue({ data: "retried" });

    await expect(responseInterceptor(error)).resolves.toEqual({ data: "retried" });
    expect(plainPostMock).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN, null, {
      baseURL: "https://api.example",
      params: { refreshToken: "refresh" },
      withCredentials: true,
    });
    expect(originalRequest.headers.Authorization).toBe("Bearer fresh-token");
    expect(originalRequest.url).toBe("/check-session?bearerToken=fresh-token");
    expect(instanceMock).toHaveBeenCalledWith(originalRequest);
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}")).toMatchObject({
      token: "fresh-token",
      refreshToken: "fresh-refresh",
    });
    expect(localStorage.getItem("token")).toBe("fresh-token");
  });

  it("queues concurrent 401 requests behind a single refresh request", async () => {
    const responseInterceptor = getResponseInterceptor();
    let resolveRefresh: ((value: unknown) => void) | undefined;
    plainPostMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
    instanceMock.mockResolvedValue({ ok: true });
    localStorage.setItem("auth", JSON.stringify({ token: "expired", refreshToken: "refresh" }));

    const firstRequest: RequestConfig = { url: "/first", headers: {} };
    const secondRequest: RequestConfig = { url: "/second", headers: {} };
    const first = responseInterceptor({ config: firstRequest, response: { status: 401 } });
    await Promise.resolve();
    const second = responseInterceptor({ config: secondRequest, response: { status: 401 } });
    resolveRefresh?.({ data: { accessToken: "fresh-token" } });

    await expect(first).resolves.toEqual({ ok: true });
    await expect(second).resolves.toEqual({ ok: true });
    expect(plainPostMock).toHaveBeenCalledOnce();
    expect(secondRequest.headers.Authorization).toBe("Bearer fresh-token");
  });

  it("returns the original request error when refresh fails or has no token", async () => {
    const responseInterceptor = getResponseInterceptor();
    const refreshError = new Error("Refresh unavailable");
    const request: RequestConfig = { url: "/users", headers: {} };
    const error = { config: request, response: { status: 401 }, message: "Unauthorized" };
    localStorage.setItem("auth", JSON.stringify({ token: "expired", refreshToken: "refresh" }));
    plainPostMock.mockRejectedValue(refreshError);

    await expect(responseInterceptor(error)).rejects.toBe(error);

    plainPostMock.mockResolvedValue({ data: { data: {} } });
    const secondError = { config: { url: "/users", headers: {} }, response: { status: 401 } };
    await expect(responseInterceptor(secondError)).rejects.toBe(secondError);
  });
});
