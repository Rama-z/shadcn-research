// src/features/auth/auth.api.ts
import axios from "axios";
import { axiosInstance } from "@/lib/axios";
import { isUnauthorizedError, refreshAccessToken } from "@/lib/auth-token";
import { getStoredAuth, normalizeAuthUser, type AuthUser } from "@/lib/auth";
import { getApiUrl } from "@/lib/runtime-config";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";
import type { LoginPayload, LoginResponse, User } from "./auth.types";

export async function login(payload: LoginPayload) {
  const response = await axiosInstance.post<LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, payload, {
    withCredentials: true,
  });

  return response.data;
}

export async function logout(payload?: Record<string, unknown>) {
  const response = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT, payload, {
    withCredentials: true,
  });

  return response.data;
}

export async function getMe() {
  const response = await axiosInstance.get<User>("/auth/me");

  return response.data;
}

/**
 * Refresh the current session through the shared refresh flow.
 *
 * The underlying request supports both the current refreshToken query
 * contract and a future HttpOnly cookie contract.
 */
export async function refreshSession(): Promise<LoginResponse["data"]> {
  const authData = localStorage.getItem("auth");

  if (!authData) {
    throw new Error("No auth data in localStorage");
  }

  let parsedAuth: Record<string, unknown>;

  try {
    const parsed: unknown = JSON.parse(authData);

    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid auth data");
    }

    parsedAuth = parsed as Record<string, unknown>;
  } catch {
    throw new Error("Invalid auth data in localStorage");
  }

  if (!parsedAuth.refreshToken && !parsedAuth.refresh_token) {
    throw new Error("No refreshToken found");
  }

  const result = await refreshAccessToken();

  return result.data as LoginResponse["data"];
}

/**
 * Check if the current session is still valid using the stored bearer token.
 * Calls /user/api/v1/public/check-session with the token as a query param.
 * A 401 triggers one shared refresh attempt, then the check is retried once.
 */
const requestCheckSession = async (): Promise<AuthUser> => {
  const authData = localStorage.getItem("auth");
  const storedAuth = getStoredAuth();
  if (!storedAuth) {
    throw new Error(authData ? "No token found" : "No auth data in localStorage");
  }

  if (!storedAuth.token) {
    throw new Error("No token found");
  }

  const response = await axios.get(API_ENDPOINTS.AUTH.CHECK_SESSION, {
    baseURL: getApiUrl(),
    params: { bearerToken: storedAuth.token },
    withCredentials: true,
  });

  const responseBody = response.data;

  // Some deployments return an HTTP 200 envelope containing a 401 status.
  // Convert that shape into the same error path as a real HTTP 401.
  if (responseBody?.status === 401 && responseBody?.data === null) {
    const unauthorizedError = new Error(responseBody.message || "Unauthorized") as Error & {
      statusCode: number;
    };
    unauthorizedError.statusCode = 401;
    throw unauthorizedError;
  }

  const data = responseBody?.data ?? responseBody;

  if (!data || typeof data !== "object") {
    throw new Error("Invalid check-session response");
  }

  return normalizeAuthUser(data);
};

export async function checkSession(): Promise<AuthUser> {
  try {
    return await requestCheckSession();
  } catch (error) {
    if (!isUnauthorizedError(error)) {
      throw error;
    }

    await refreshAccessToken();
    return requestCheckSession();
  }
}
