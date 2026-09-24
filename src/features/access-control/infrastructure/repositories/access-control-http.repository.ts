import { AccessControlFailure } from "../../application/access-control.failure";
import type { FeatureCatalogRepository } from "../../domain/repositories/feature-catalog.repository";
import type { OwnProfileRepository } from "../../domain/repositories/own-profile.repository";
import type { RoleRepository } from "../../domain/repositories/role.repository";
import type { UserAccountRepository } from "../../domain/repositories/user-account.repository";
import {
  toFeatureGrants,
  toFeatureGroups,
  toOwnProfile,
  toRolePage,
  toUserAccountPage,
} from "../adapters/access-control.adapter";
import {
  createAccessControlApi,
  type AccessControlApi,
  type AccessControlHttpClient,
} from "../api/access-control.api";

const statusOf = (error: unknown) => {
  if (typeof error !== "object" || error === null) return undefined;
  const candidate = error as { statusCode?: unknown; response?: { status?: unknown } };
  const status = candidate.response?.status ?? candidate.statusCode;
  return typeof status === "number" ? status : undefined;
};

const toFailure = (error: unknown): AccessControlFailure => {
  if (error instanceof AccessControlFailure) return error;
  const status = statusOf(error);
  if (status === 400 || status === 422) {
    return new AccessControlFailure("validation", "The submitted data is invalid.", {
      cause: error,
    });
  }
  if (status === 409) {
    return new AccessControlFailure("conflict", "The operation conflicts with current data.", {
      cause: error,
    });
  }
  if (status === 401 || status === 403) {
    return new AccessControlFailure("forbidden", "Access to this operation was denied.", {
      cause: error,
    });
  }
  if (status === 404) {
    return new AccessControlFailure("not-found", "The requested data was not found.", {
      cause: error,
    });
  }
  return new AccessControlFailure("transient", "The service is temporarily unavailable.", {
    cause: error,
  });
};

const execute = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    throw toFailure(error);
  }
};

export class AccessControlHttpRepository
  implements RoleRepository, FeatureCatalogRepository, UserAccountRepository, OwnProfileRepository
{
  constructor(private readonly api: AccessControlApi) {}

  listRoles(query: Parameters<RoleRepository["listRoles"]>[0]) {
    return execute(async () => toRolePage(await this.api.listRoles(query)));
  }

  listRoleFeatureGrants(roleId: number) {
    return execute(async () => toFeatureGrants(await this.api.listRoleFeatureGrants(roleId)));
  }

  createRole(command: Parameters<RoleRepository["createRole"]>[0]) {
    return execute(() => this.api.createRole(command));
  }

  updateRole(roleId: number, command: Parameters<RoleRepository["updateRole"]>[1]) {
    return execute(() => this.api.updateRole(roleId, command));
  }

  deleteRole(roleId: number) {
    return execute(() => this.api.deleteRole(roleId));
  }

  toggleRoleStatus(roleId: number) {
    return execute(() => this.api.toggleRoleStatus(roleId));
  }

  listFeatureGroups() {
    return execute(async () => toFeatureGroups(await this.api.listFeatureGroups()));
  }

  listUserAccounts(query: Parameters<UserAccountRepository["listUserAccounts"]>[0]) {
    return execute(async () => toUserAccountPage(await this.api.listUserAccounts(query)));
  }

  createUserAccount(command: Parameters<UserAccountRepository["createUserAccount"]>[0]) {
    return execute(() => this.api.createUserAccount(command));
  }

  updateUserAccount(
    userId: string,
    command: Parameters<UserAccountRepository["updateUserAccount"]>[1]
  ) {
    return execute(() => this.api.updateUserAccount(userId, command));
  }

  deleteUserAccount(userId: string) {
    return execute(() => this.api.deleteUserAccount(userId));
  }

  toggleUserAccountStatus(userId: string) {
    return execute(() => this.api.toggleUserAccountStatus(userId));
  }

  getOwnProfile() {
    return execute(async () => toOwnProfile(await this.api.getOwnProfile()));
  }

  updateOwnProfile(command: Parameters<OwnProfileRepository["updateOwnProfile"]>[0]) {
    return execute(async () => toOwnProfile(await this.api.updateOwnProfile(command)));
  }
}

export function createAccessControlHttpRepository(client: AccessControlHttpClient) {
  return new AccessControlHttpRepository(createAccessControlApi(client));
}
