import axios from "axios";
import type { AxiosInstance, AxiosRequestConfig } from "axios";

import { getApiUrl } from "@/lib/runtime-config";

const AUTH_REFRESH_ENDPOINT = "/user/api/v1/public/refresh";

type RetryableRequestConfig = AxiosRequestConfig & {
  _isRetry?: boolean;
};

interface AxiosAuthRuntime {
  loadCredential(): { accessToken: string } | null;
  refreshCredential(): Promise<{ accessToken: string }>;
  onTerminalFailure(): void;
}

let authRuntime: AxiosAuthRuntime | null = null;

export function configureAxiosAuth(runtime: AxiosAuthRuntime) {
  authRuntime = runtime;
}

const isUnauthorizedError = (error: unknown) => {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { response?: { status?: number }; statusCode?: number };
  return candidate.response?.status === 401 || candidate.statusCode === 401;
};

// ---------------------------------------------------------------------------
// Instance cache — keyed by baseURL to avoid duplicate interceptors
// ---------------------------------------------------------------------------
const instanceCache = new Map<string, AxiosInstance>();

/**
 * Creates (or retrieves from cache) a fully-configured Axios instance for the
 * given `baseURL`. Each instance has:
 *  - `baseURL` baked in
 *  - Auth request interceptor (Bearer token injection)
 *  - 401 response interceptor with silent token refresh + request queue
 *
 * @example
 * ```ts
 * // in reference.api.ts
 * const API_URL = import.meta.env.VITE_API_URL;
 * const http = createAxios(API_URL);
 * http.get("/reference/api/v1/2g/search");
 *
 * // in data-quality.api.ts
 * const DQ_API_URL = import.meta.env.VITE_API_URL_DATA_QUALITY;
 * const http = createAxios(DQ_API_URL);
 * http.get("/api/v1/data-quality/2g");
 * ```
 */
export function createAxios(baseURL: string): AxiosInstance {
  const cached = instanceCache.get(baseURL);
  if (cached) return cached;

  const instance = axios.create({ baseURL });

  // ---- Request interceptor: attach Bearer token ----
  instance.interceptors.request.use(
    (config) => {
      const isPublicEndpoint = config.url?.includes("/public/");
      const credential = authRuntime?.loadCredential();

      // Public auth endpoints must not receive a stale bearer token from a
      // previous session. They can still use an HttpOnly cookie through the
      // endpoint-specific `withCredentials` configuration.
      if (isPublicEndpoint) {
        return config;
      }

      if (credential?.accessToken) {
        config.headers.Authorization = `Bearer ${credential.accessToken}`;
      } else {
        return Promise.reject(new Error("No authenticated credential. Request prevented."));
      }

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // ---- Response interceptor: 401 refresh + retry ----
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as RetryableRequestConfig | undefined;

      if (
        isUnauthorizedError(error) &&
        originalRequest &&
        !originalRequest._isRetry &&
        !originalRequest.url?.includes(AUTH_REFRESH_ENDPOINT)
      ) {
        originalRequest._isRetry = true;

        try {
          if (!authRuntime) throw new Error("Authentication runtime is not configured.");
          const { accessToken } = await authRuntime.refreshCredential();

          if (originalRequest.url?.includes("bearerToken=")) {
            originalRequest.url = originalRequest.url.replace(
              /bearerToken=[^&]+/,
              `bearerToken=${encodeURIComponent(accessToken)}`
            );
          }

          originalRequest.headers = originalRequest.headers ?? {};
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return instance(originalRequest);
        } catch {
          authRuntime?.onTerminalFailure();
          return Promise.reject(error);
        }
      }

      const customError = {
        ...error,
        message:
          error.response?.data?.error?.message ||
          error.response?.data?.message ||
          error.message ||
          "An unexpected error occurred",
        statusCode: error.response?.status || error.statusCode || 500,
        errors: error.response?.data?.errors,
      };

      return Promise.reject(customError);
    }
  );

  instanceCache.set(baseURL, instance);
  return instance;
}

// ---------------------------------------------------------------------------
// Default instance — backward-compatible for existing consumers
// ---------------------------------------------------------------------------
export const axiosInstance = createAxios(getApiUrl());
