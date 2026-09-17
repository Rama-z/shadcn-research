/** Mendefinisikan identitas pengguna terautentikasi beserta fitur yang boleh diaksesnya. */
export interface AuthPrincipal {
  readonly username: string;
  readonly fullname?: string;
  readonly fullName?: string;
  readonly email?: string;
  readonly role?: string;
  readonly loginMethod?: string;
  readonly userConfig?: unknown;
  readonly id?: unknown;
  readonly organization?: unknown;
  readonly department?: unknown;
  readonly position?: unknown;
  readonly phone?: unknown;
  readonly status?: unknown;
  readonly pictUrl?: unknown;
  readonly featureKeys: readonly string[];
}
