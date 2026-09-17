export type LoginMethod = "LDAP" | "LOCAL";

export interface UserAccount {
  readonly id: string;
  readonly fullName?: string;
  readonly username: string;
  readonly email?: string;
  readonly organization?: string;
  readonly department?: string;
  readonly position?: string;
  readonly roleName?: string;
  readonly phone?: string;
  readonly lastLoggedInAt?: string;
  readonly status?: string;
  readonly loginMethod?: LoginMethod;
  readonly enabled?: boolean;
  readonly pictureUrl?: string;
}
