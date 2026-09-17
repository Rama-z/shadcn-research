/** Mengimplementasikan kontrak AuthGateway melalui endpoint login, pemeriksaan sesi, dan logout. */
import type { AuthGateway, LoginCredentials } from "../application/auth.gateway";
import { AuthSessionFailure } from "../application/auth-session.error";
import { AuthContractError } from "./auth-contract.error";
import { toAuthenticatedSession, toAuthPrincipal } from "./auth.mapper";
import type { RefreshedCredential } from "./token-refresher";

const LOGIN_ENDPOINT = "/user/api/v1/public/login";
const CHECK_SESSION_ENDPOINT = "/user/api/v1/public/check-session";
const LOGOUT_ENDPOINT = "/user/api/v1/public/logout";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const isUnauthorized = (error: unknown) => {
  if (!isRecord(error)) return false;
  const response = isRecord(error.response) ? error.response : undefined;
  return response?.status === 401 || error.statusCode === 401;
};

const classifiedSessionFailure = (error: unknown) => {
  if (error instanceof AuthSessionFailure) return error;
  const terminal = isUnauthorized(error) || error instanceof AuthContractError;
  return new AuthSessionFailure(
    terminal ? "terminal" : "transient",
    error instanceof Error ? error.message : "Session validation failed.",
    { cause: error }
  );
};

export interface AuthHttpClient {
  get(
    url: string,
    config: { params: { bearerToken: string }; withCredentials: true }
  ): Promise<{ data: unknown }>;
  post(url: string, body?: unknown, config?: { withCredentials: true }): Promise<{ data: unknown }>;
}

export function createAuthHttpGateway({
  client,
  refresh,
}: {
  client: AuthHttpClient;
  refresh: () => Promise<RefreshedCredential>;
}): AuthGateway {
  const requestSession = async (accessToken: string) => {
    const response = await client.get(CHECK_SESSION_ENDPOINT, {
      params: { bearerToken: accessToken },
      withCredentials: true,
    });
    const body = response.data;
    if (isRecord(body) && body.status === 401 && body.data === null) {
      const unauthorized = new Error(
        typeof body.message === "string" ? body.message : "Unauthorized"
      ) as Error & { statusCode: number };
      unauthorized.statusCode = 401;
      throw unauthorized;
    }
    return toAuthPrincipal(body);
  };

  return {
    async login(credentials: LoginCredentials) {
      const response = await client.post(LOGIN_ENDPOINT, credentials, {
        withCredentials: true,
      });
      return toAuthenticatedSession(response.data);
    },
    async checkSession(accessToken) {
      try {
        return await requestSession(accessToken);
      } catch (error) {
        if (!isUnauthorized(error)) throw classifiedSessionFailure(error);

        let refreshed: RefreshedCredential;
        try {
          refreshed = await refresh();
        } catch (refreshError) {
          throw new AuthSessionFailure("terminal", "Session refresh failed.", {
            cause: refreshError,
          });
        }

        try {
          return await requestSession(refreshed.accessToken);
        } catch (retryError) {
          throw classifiedSessionFailure(retryError);
        }
      }
    },
    async logout(refreshToken) {
      await client.post(LOGOUT_ENDPOINT, refreshToken ? { refreshToken } : undefined, {
        withCredentials: true,
      });
    },
  };
}
