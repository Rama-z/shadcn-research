/** Mengelola siklus hidup sesi autentikasi dan menjadi sumber state auth bagi layer presentation. */
import type { AuthPrincipal } from "../domain/auth-principal";
import type { AuthGateway } from "./auth.gateway";
import type { LoginCredentials } from "./auth.gateway";
import { AuthSessionFailure } from "./auth-session.error";
import type { SessionRepository } from "./session.repository";

export type AuthState =
  | { readonly status: "restoring" }
  | { readonly status: "anonymous" }
  | { readonly status: "authenticated"; readonly principal: AuthPrincipal };

export interface AuthSessionService {
  getState(): AuthState;
  subscribe(listener: () => void): () => void;
  restoreSession(): Promise<AuthState>;
  revalidateSession(): Promise<AuthState>;
  login(credentials: LoginCredentials): Promise<AuthPrincipal>;
  logout(): Promise<void>;
  replacePrincipal(principal: AuthPrincipal): void;
  expireSession(): void;
}

export function createAuthSessionService({
  repository,
  gateway,
  clearUserCache,
}: {
  repository: SessionRepository;
  gateway: AuthGateway;
  clearUserCache: () => void;
}): AuthSessionService {
  let state: AuthState = { status: "restoring" };
  let restorePromise: Promise<AuthState> | null = null;
  let revalidationPromise: Promise<AuthState> | null = null;
  const listeners = new Set<() => void>();

  const setState = (nextState: AuthState) => {
    state = nextState;
    listeners.forEach((listener) => listener());
    return state;
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    restoreSession() {
      if (!restorePromise) {
        restorePromise = (async () => {
          const stored = repository.load();
          if (!stored) return setState({ status: "anonymous" });

          try {
            const principal = await gateway.checkSession(stored.accessToken);
            repository.save({ ...(repository.load() ?? stored), principal });
            return setState({ status: "authenticated", principal });
          } catch (error) {
            if (error instanceof AuthSessionFailure && error.kind === "terminal") {
              repository.clear();
            }
            return setState({ status: "anonymous" });
          }
        })().finally(() => {
          restorePromise = null;
        });
      }
      return restorePromise;
    },
    revalidateSession() {
      if (!revalidationPromise) {
        revalidationPromise = (async () => {
          const previous = state;
          const stored = repository.load();
          if (!stored || previous.status !== "authenticated") {
            return setState({ status: "anonymous" });
          }

          try {
            const principal = await gateway.checkSession(stored.accessToken);
            repository.save({ ...(repository.load() ?? stored), principal });
            return setState({ status: "authenticated", principal });
          } catch (error) {
            if (error instanceof AuthSessionFailure && error.kind === "terminal") {
              repository.clear();
              return setState({ status: "anonymous" });
            }
            return previous;
          }
        })().finally(() => {
          revalidationPromise = null;
        });
      }
      return revalidationPromise;
    },
    async login(credentials) {
      const session = await gateway.login(credentials);
      clearUserCache();
      repository.save(session);
      setState({ status: "authenticated", principal: session.principal });
      return session.principal;
    },
    async logout() {
      const refreshToken = repository.load()?.refreshToken;
      try {
        await gateway.logout(refreshToken);
      } catch {
        // A remote logout failure must not preserve local authentication.
      } finally {
        repository.clear();
        clearUserCache();
        setState({ status: "anonymous" });
      }
    },
    replacePrincipal(principal) {
      const stored = repository.load();
      if (!stored) return;
      repository.save({ ...stored, principal });
      setState({ status: "authenticated", principal });
    },
    expireSession() {
      repository.clear();
      clearUserCache();
      setState({ status: "anonymous" });
    },
  };
}
