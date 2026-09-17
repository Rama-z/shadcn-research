/** Memperbarui access token secara terkoordinasi dan menyimpan kredensial terbaru ke repository sesi. */
import { z } from "zod";

import type { SessionRepository } from "../application/session.repository";
import { AuthContractError } from "./auth-contract.error";

const nonEmptyString = z.string().trim().min(1);
const refreshDataSchema = z.object({
  accessToken: nonEmptyString.optional(),
  access_token: nonEmptyString.optional(),
  token: nonEmptyString.optional(),
  jwt: nonEmptyString.optional(),
  refreshToken: nonEmptyString.optional(),
  refresh_token: nonEmptyString.optional(),
});

export interface RefreshedCredential {
  readonly accessToken: string;
  readonly refreshToken?: string;
}

export interface RefreshHttpClient {
  post(
    url: string,
    body: null,
    config: { params?: { refreshToken: string }; withCredentials: true }
  ): Promise<{ data: unknown }>;
}

const unwrapRefreshData = (response: unknown): unknown => {
  if (typeof response !== "object" || response === null || !("data" in response)) return response;
  const first = response.data;
  if (typeof first === "object" && first !== null && "data" in first) return first.data;
  return first;
};

export function createTokenRefresher({
  repository,
  client,
}: {
  repository: SessionRepository;
  client: RefreshHttpClient;
}): () => Promise<RefreshedCredential> {
  let refreshPromise: Promise<RefreshedCredential> | null = null;

  return () => {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const stored = repository.load();
        const response = await client.post("/user/api/v1/public/refresh", null, {
          ...(stored?.refreshToken ? { params: { refreshToken: stored.refreshToken } } : {}),
          withCredentials: true,
        });
        const result = refreshDataSchema.safeParse(unwrapRefreshData(response));
        if (!result.success) {
          throw new AuthContractError("Refresh response is missing a valid access token.");
        }

        const accessToken =
          result.data.accessToken ??
          result.data.access_token ??
          result.data.token ??
          result.data.jwt;
        if (!accessToken) {
          throw new AuthContractError("Refresh response is missing a valid access token.");
        }
        const refreshToken =
          result.data.refreshToken ?? result.data.refresh_token ?? stored?.refreshToken;
        repository.save({
          ...(stored ?? {}),
          accessToken,
          ...(refreshToken ? { refreshToken } : {}),
        });
        return { accessToken, ...(refreshToken ? { refreshToken } : {}) };
      })().finally(() => {
        refreshPromise = null;
      });
    }
    return refreshPromise;
  };
}
