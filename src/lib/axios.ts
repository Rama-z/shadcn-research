import axios from "axios";
import type { AxiosInstance, AxiosRequestConfig } from "axios";

import { getStoredAuth } from "@/lib/auth";
import { refreshAccessToken, isUnauthorizedError } from "@/lib/auth-token";
import { getApiUrl } from "@/lib/runtime-config";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";

type RetryableRequestConfig = AxiosRequestConfig & {
  _isRetry?: boolean;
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
      const authData = localStorage.getItem("auth");
      const storedAuth = getStoredAuth();

      // Public auth endpoints must not receive a stale bearer token from a
      // previous session. They can still use an HttpOnly cookie through the
      // endpoint-specific `withCredentials` configuration.
      if (isPublicEndpoint) {
        return config;
      }

      if (storedAuth?.token) {
        config.headers.Authorization = `Bearer ${storedAuth.token}`;
      } else {
        if (authData) {
          try {
            JSON.parse(authData);
          } catch {
            return Promise.reject(new Error("Invalid auth data. Request prevented."));
          }

          return Promise.reject(new Error("No auth token found. Request prevented."));
        }

        return Promise.reject(
          new Error("No auth string found in local storage. Request prevented.")
        );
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
        !originalRequest.url?.includes(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN)
      ) {
        originalRequest._isRetry = true;

        try {
          const { accessToken } = await refreshAccessToken();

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
          // Preserve the original API error. The caller can decide how to
          // transition the UI to the login state when refresh is rejected.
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
