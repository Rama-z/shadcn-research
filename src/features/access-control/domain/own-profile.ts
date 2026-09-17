export interface OwnProfile {
  readonly id: string;
  readonly username: string;
  readonly fullName?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly organization?: string;
  readonly department?: string;
  readonly position?: string;
  readonly pictureUrl?: string;
  readonly roleName?: string;
  readonly loginMethod?: "LDAP" | "LOCAL";
}

export interface PersonalProfileFields {
  readonly fullName: string;
  readonly email?: string;
  readonly phone?: string;
  readonly organization?: string;
  readonly department?: string;
  readonly position?: string;
  readonly pictureUrl?: string;
}
