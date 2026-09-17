import { beforeEach, describe, expect, it, vi } from "vitest";

type RequestConfig = {
  url?: string;
  headers: Record<string, string>;
  _isRetry?: boolean;
};

const {
  createMock,
  instanceMock,
  requestUseMock,
  responseUseMock,
  loadCredentialMock,
  refreshCredentialMock,
  terminalFailureMock,
  getApiUrlMock,
} = vi.hoisted(() => {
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
    loadCredentialMock: vi.fn(),
    refreshCredentialMock: vi.fn(),
    terminalFailureMock: vi.fn(),
    getApiUrlMock: vi.fn(() => "https://api.example"),
  };
});

vi.mock("axios", () => ({
  default: {
    create: createMock,
  },
}));

vi.mock("@/lib/runtime-config", () => ({
  getApiUrl: getApiUrlMock,
}));

import { configureAxiosAuth, createAxios } from "./axios";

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
  instanceMock.mockReset();
  loadCredentialMock.mockReset().mockReturnValue(null);
  refreshCredentialMock.mockReset();
  terminalFailureMock.mockReset();
  configureAxiosAuth({
    loadCredential: loadCredentialMock,
    refreshCredential: refreshCredentialMock,
    onTerminalFailure: terminalFailureMock,
  });
});

describe("Axios authentication interceptors", () => {
  it("injects bearer tokens and allows public requests without authentication", async () => {
    const requestInterceptor = getRequestInterceptor();
    const publicConfig = { url: "/user/api/v1/public/login", headers: {} };
    const privateConfig = { url: "/users", headers: {} };

    expect(requestInterceptor(publicConfig)).toBe(publicConfig);
    await expect(requestInterceptor(privateConfig)).rejects.toThrow(
      "No authenticated credential. Request prevented."
    );

    loadCredentialMock.mockReturnValue({ accessToken: "access-token" });
    const authenticatedConfig: RequestConfig = { url: "/users", headers: {} };
    expect(requestInterceptor(authenticatedConfig)).toBe(authenticatedConfig);
    expect(authenticatedConfig.headers.Authorization).toBe("Bearer access-token");
  });

  it("rejects private requests when the auth runtime has no credential", async () => {
    const requestInterceptor = getRequestInterceptor();

    await expect(requestInterceptor({ url: "/users", headers: {} })).rejects.toThrow(
      "No authenticated credential. Request prevented."
    );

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

  it("expires the runtime and preserves the original 401 when refresh fails", async () => {
    const responseInterceptor = getResponseInterceptor();
    const error = {
      config: { url: "/users", headers: {} },
      response: { status: 401 },
      message: "Unauthorized",
    };
    refreshCredentialMock.mockRejectedValueOnce(new Error("No cookie session"));

    await expect(responseInterceptor(error)).rejects.toBe(error);
    expect(refreshCredentialMock).toHaveBeenCalledOnce();
    expect(terminalFailureMock).toHaveBeenCalledOnce();
  });

  it("refreshes a 401 request, updates storage, and retries the original request", async () => {
    const responseInterceptor = getResponseInterceptor();
    const originalRequest: RequestConfig = {
      url: "/check-session?bearerToken=expired",
      headers: {},
    };
    const error = { config: originalRequest, response: { status: 401 }, message: "Unauthorized" };
    refreshCredentialMock.mockResolvedValue({ accessToken: "fresh-token" });
    instanceMock.mockResolvedValue({ data: "retried" });

    await expect(responseInterceptor(error)).resolves.toEqual({ data: "retried" });
    expect(refreshCredentialMock).toHaveBeenCalledOnce();
    expect(originalRequest.headers.Authorization).toBe("Bearer fresh-token");
    expect(originalRequest.url).toBe("/check-session?bearerToken=fresh-token");
    expect(instanceMock).toHaveBeenCalledWith(originalRequest);
  });

  it("returns the original request error when refresh fails or has no token", async () => {
    const responseInterceptor = getResponseInterceptor();
    const refreshError = new Error("Refresh unavailable");
    const request: RequestConfig = { url: "/users", headers: {} };
    const error = { config: request, response: { status: 401 }, message: "Unauthorized" };
    refreshCredentialMock.mockRejectedValue(refreshError);

    await expect(responseInterceptor(error)).rejects.toBe(error);

    refreshCredentialMock.mockRejectedValue(new Error("Refresh response missing token"));
    const secondError = { config: { url: "/users", headers: {} }, response: { status: 401 } };
    await expect(responseInterceptor(secondError)).rejects.toBe(secondError);
  });
});
