/** Mendefinisikan kontrak operasi autentikasi yang harus disediakan oleh layer infrastructure. */
import type { AuthPrincipal } from "../domain/auth-principal";
import type { StoredAuthSession } from "./session.repository";

export interface LoginCredentials {
  readonly username: string;
  readonly password: string;
}

export interface AuthenticatedSession extends StoredAuthSession {
  readonly principal: AuthPrincipal;
}

export interface AuthGateway {
  login(credentials: LoginCredentials): Promise<AuthenticatedSession>;
  checkSession(accessToken: string): Promise<AuthPrincipal>;
  logout(refreshToken?: string): Promise<void>;
}
