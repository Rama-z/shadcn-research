/** Mendefinisikan bentuk sesi tersimpan dan kontrak penyimpanan sesi autentikasi. */
import type { AuthPrincipal } from "../domain/auth-principal";

export interface StoredAuthSession {
  readonly accessToken: string;
  readonly refreshToken?: string;
  readonly principal?: AuthPrincipal;
}

export interface SessionRepository {
  load(): StoredAuthSession | null;
  save(session: StoredAuthSession): void;
  clear(): void;
}
