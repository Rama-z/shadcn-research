import axios from "axios";
import type { AxiosInstance } from "axios";

import { getApiUrl } from "@/lib/runtime-config";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";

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
      const auth = localStorage.getItem("auth");

      if (auth) {
        try {
          const parsedAuth = JSON.parse(auth);
          if (parsedAuth?.token) {
            config.headers.Authorization = `Bearer ${parsedAuth.token}`;
          } else if (!isPublicEndpoint) {
            return Promise.reject(new Error("No auth token found. Request prevented."));
          }
        } catch {
          localStorage.removeItem("auth");
          if (!isPublicEndpoint) {
            return Promise.reject(new Error("Invalid auth data. Request prevented."));
          }
        }
      } else if (!isPublicEndpoint) {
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

  // ---- Response interceptor: 401 refresh + queue ----
  let isRefreshing = false;
  let failedQueue: Array<{
    resolve: (value?: unknown) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  const processQueue = (error: unknown, token: string | null = null) => {
    failedQueue.forEach((prom) => {
      if (error) {
        prom.reject(error);
      } else {
        prom.resolve(token);
      }
    });
    failedQueue = [];
  };

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (
        (error.response?.status === 401 || error.statusCode === 401) &&
        originalRequest &&
        !originalRequest._isRetry &&
        !originalRequest.url?.includes(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN)
      ) {
        if (isRefreshing) {
          return new Promise(function (resolve, reject) {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return instance(originalRequest);
            })
            .catch((err) => {
              return Promise.reject(err);
            });
        }

        originalRequest._isRetry = true;
        isRefreshing = true;

        const authData = localStorage.getItem("auth");
        const parsedAuth = authData ? JSON.parse(authData) : null;
        const refreshToken = parsedAuth?.refreshToken;

        if (!refreshToken) {
          isRefreshing = false;
          return Promise.reject(error);
        }

        // Token refresh always goes to the primary auth API
        const authBaseUrl = getApiUrl();

        try {
          const response = await axios.post(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN, null, {
            baseURL: authBaseUrl,
            params: { refreshToken },
          });

          const newAccessToken =
            response.data?.accessToken ||
            response.data?.data?.accessToken ||
            response.data?.token ||
            response.data?.data?.token;

          const newRefreshToken =
            response.data?.refreshToken || response.data?.data?.refreshToken;

          if (newAccessToken) {
            localStorage.setItem(
              "auth",
              JSON.stringify({
                ...parsedAuth,
                token: newAccessToken,
                refreshToken: newRefreshToken || refreshToken,
              })
            );

            processQueue(null, newAccessToken);

            // If the URL passes bearerToken directly (like in check session), we must swap it out too!
            if (originalRequest.url?.includes("bearerToken=")) {
              originalRequest.url = originalRequest.url.replace(
                /bearerToken=[^&]+/,
                `bearerToken=${newAccessToken}`
              );
            }

            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return instance(originalRequest);
          } else {
            processQueue(new Error("Token refresh response missing token."));
            return Promise.reject(error);
          }
        } catch (refreshError) {
          processQueue(refreshError, null);
          return Promise.reject(error);
        } finally {
          isRefreshing = false;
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
