/** Merangkai seluruh dependency autentikasi menjadi service dan helper kredensial yang siap digunakan aplikasi. */
import type { AuthSessionService } from "./application/auth-session.service";
import { createAuthSessionService } from "./application/auth-session.service";
import { createAuthHttpGateway, type AuthHttpClient } from "./infrastructure/auth.http-gateway";
import { createBrowserSessionRepository } from "./infrastructure/browser-session.repository";
import { createTokenRefresher } from "./infrastructure/token-refresher";

export interface AuthComposition {
  readonly service: AuthSessionService;
  readonly loadCredential: () => { accessToken: string } | null;
  readonly refreshCredential: () => Promise<{ accessToken: string }>;
}

export function createAuthComposition({
  storage,
  client,
  clearUserCache,
}: {
  storage: Storage;
  client: AuthHttpClient;
  clearUserCache: () => void;
}): AuthComposition {
  const repository = createBrowserSessionRepository(storage);
  const refreshCredential = createTokenRefresher({ repository, client });
  const gateway = createAuthHttpGateway({ client, refresh: refreshCredential });
  const service = createAuthSessionService({ repository, gateway, clearUserCache });

  return {
    service,
    loadCredential: () => {
      const session = repository.load();
      return session ? { accessToken: session.accessToken } : null;
    },
    refreshCredential,
  };
}
