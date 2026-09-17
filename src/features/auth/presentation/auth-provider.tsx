/** Menghubungkan AuthSessionService ke React context serta memulihkan dan memvalidasi ulang sesi pengguna. */
import { useEffect, useSyncExternalStore, type PropsWithChildren } from "react";

import type { AuthSessionService } from "../application/auth-session.service";
import { hasFeature } from "../domain/access-policy";
import { AuthContext, type AuthContextValue } from "./auth-context";

export function AuthProvider({
  service,
  children,
}: PropsWithChildren<{ service: AuthSessionService }>) {
  const state = useSyncExternalStore(service.subscribe, service.getState, service.getState);

  useEffect(() => {
    void service.restoreSession();

    const revalidateOnFocus = () => {
      if (service.getState().status === "authenticated") {
        void service.revalidateSession();
      }
    };
    window.addEventListener("focus", revalidateOnFocus);
    return () => window.removeEventListener("focus", revalidateOnFocus);
  }, [service]);

  const principal = state.status === "authenticated" ? state.principal : null;
  const value: AuthContextValue = {
    state,
    principal,
    login: (credentials) => service.login(credentials),
    logout: () => service.logout(),
    replacePrincipal: (nextPrincipal) => service.replacePrincipal(nextPrincipal),
    hasFeature: (featureKey) => hasFeature(principal, featureKey),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
