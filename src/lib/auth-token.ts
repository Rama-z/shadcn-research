import axios from "axios";

import { getApiUrl } from "@/lib/runtime-config";
import { getStoredAuth, setStoredAuth, type AuthSession } from "@/lib/auth";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";

type UnknownRecord = Record<string, unknown>;

export type RefreshTokenData = UnknownRecord;

export interface RefreshAccessTokenResult {
  accessToken: string;
  refreshToken?: string;
  data: RefreshTokenData;
  session: AuthSession;
}

let refreshPromise: Promise<RefreshAccessTokenResult> | null = null;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const getString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim().length > 0 ? value : undefined;

const getCandidates = (payload: unknown): UnknownRecord[] => {
  if (!isRecord(payload)) {
    return [];
  }

  const nested = [payload.data, payload.result, payload.auth, payload.session]
    .filter(isRecord)
    .flatMap((candidate) => [candidate, candidate.data])
    .filter(isRecord);

  return [payload, ...nested];
};

const getRefreshTokenData = (payload: unknown): RefreshTokenData | null => {
  const candidates = getCandidates(payload);

  return candidates.find((candidate) =>
    [candidate.accessToken, candidate.access_token, candidate.token, candidate.jwt].some(
      (value) => Boolean(getString(value))
    )
  ) ?? null;
};

const getAccessToken = (data: RefreshTokenData) =>
  getString(data.accessToken) ??
  getString(data.access_token) ??
  getString(data.token) ??
  getString(data.jwt);

const getRefreshToken = (data: RefreshTokenData) =>
  getString(data.refreshToken) ?? getString(data.refresh_token);

const getStoredRefreshToken = (): string | undefined => {
  const authData = localStorage.getItem("auth");

  if (!authData) {
    return undefined;
  }

  try {
    const parsedAuth: unknown = JSON.parse(authData);
    return isRecord(parsedAuth)
      ? getString(parsedAuth.refreshToken) ?? getString(parsedAuth.refresh_token)
      : undefined;
  } catch {
    return undefined;
  }
};

const performRefresh = async (): Promise<RefreshAccessTokenResult> => {
  const storedAuth = getStoredAuth();
  const refreshToken = storedAuth?.refreshToken ?? getStoredRefreshToken();

  const response = await axios.post(API_ENDPOINTS.AUTH.RE_REQUEST_TOKEN, null, {
    baseURL: getApiUrl(),
    ...(refreshToken ? { params: { refreshToken } } : {}),
    // This enables an HttpOnly refresh cookie once the backend sets one.
    withCredentials: true,
  });

  const data = getRefreshTokenData(response.data);
  const accessToken = data ? getAccessToken(data) : undefined;

  if (!data || !accessToken) {
    throw new Error("Refresh response missing token");
  }

  const nextRefreshToken = getRefreshToken(data) ?? refreshToken;
  const session: AuthSession = storedAuth
    ? {
        ...storedAuth,
        token: accessToken,
        ...(nextRefreshToken ? { refreshToken: nextRefreshToken } : {}),
      }
    : {
        token: accessToken,
        ...(nextRefreshToken ? { refreshToken: nextRefreshToken } : {}),
      };

  setStoredAuth(session);

  return {
    accessToken,
    refreshToken: nextRefreshToken,
    data,
    session,
  };
};

/**
 * Refreshes the access token once for all concurrent callers.
 * The refresh request deliberately uses plain Axios so it cannot recurse
 * through the authenticated response interceptor.
 */
export const refreshAccessToken = (): Promise<RefreshAccessTokenResult> => {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

export const isUnauthorizedError = (error: unknown): boolean => {
  if (!isRecord(error)) {
    return false;
  }

  const response = isRecord(error.response) ? error.response : undefined;

  return response?.status === 401 || error.statusCode === 401;
};
