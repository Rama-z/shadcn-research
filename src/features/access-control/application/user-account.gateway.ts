import type { LoginMethod, UserAccount } from "../domain/user-account";
import type { Page } from "./page";

export type UserAccountSortField = "fullName" | "user" | "role" | "status" | "lastLoggedIn";

export interface UserAccountQuery {
  readonly search?: string;
  readonly status?: string;
  readonly role?: string;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly sort?: {
    readonly field: UserAccountSortField;
    readonly direction: "asc" | "desc";
  };
}

export interface SaveUserAccountCommand {
  readonly fullName: string;
  readonly username: string;
  readonly password?: string;
  readonly roleId: number;
  readonly email?: string;
  readonly phone?: string;
  readonly loginMethod: LoginMethod;
  readonly organization?: string;
  readonly department?: string;
  readonly position?: string;
}

export interface UserAccountGateway {
  listUserAccounts(query: UserAccountQuery): Promise<Page<UserAccount>>;
  createUserAccount(command: SaveUserAccountCommand): Promise<void>;
  updateUserAccount(userId: string, command: SaveUserAccountCommand): Promise<void>;
  deleteUserAccount(userId: string): Promise<void>;
  toggleUserAccountStatus(userId: string): Promise<void>;
}
