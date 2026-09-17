/** Menyediakan kontrak React context dan hook untuk mengakses state serta aksi autentikasi dari UI. */
import { createContext, useContext } from "react";

import type { LoginCredentials } from "../application/auth.gateway";
import type { AuthState } from "../application/auth-session.service";
import type { AuthPrincipal } from "../domain/auth-principal";

export interface AuthContextValue {
  readonly state: AuthState;
  readonly principal: AuthPrincipal | null;
  login(credentials: LoginCredentials): Promise<AuthPrincipal>;
  logout(): Promise<void>;
  replacePrincipal(principal: AuthPrincipal): void;
  hasFeature(featureKey: string): boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
