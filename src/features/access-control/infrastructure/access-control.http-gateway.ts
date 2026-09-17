import type { FeatureCatalogGateway } from "../application/feature-catalog.gateway";
import { AccessControlFailure } from "../application/access-control.failure";
import type { RoleGateway, RoleQuery } from "../application/role.gateway";
import type {
  OwnProfileGateway,
  UpdateOwnProfileCommand,
} from "../application/own-profile.gateway";
import type {
  SaveUserAccountCommand,
  UserAccountGateway,
  UserAccountQuery,
} from "../application/user-account.gateway";
import {
  toFeatureGrants,
  toFeatureGroups,
  toOwnProfile,
  toRolePage,
  toUserAccountPage,
} from "./access-control.mapper";

const ROLES_ENDPOINT = "user/api/v1/roles";
const FEATURE_GROUPS_ENDPOINT = "user/api/v1/features/grouped";
const USERS_ENDPOINT = "user/api/v1/users";
const OWN_PROFILE_ENDPOINT = "user/api/v1/users/profile";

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

export interface AccessControlHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
  post(url: string, data?: unknown): Promise<{ data: unknown }>;
  put(url: string, data?: unknown): Promise<{ data: unknown }>;
  delete(url: string): Promise<{ data: unknown }>;
}

const toRoleParams = (query: RoleQuery): Record<string, unknown> => ({
  ...(query.search ? { smartSearch: query.search } : {}),
  page: query.pageIndex,
  size: query.pageSize,
  ...(query.sort ? { sortBy: query.sort.field, sortDir: query.sort.direction.toUpperCase() } : {}),
});

const toRolePayload = (command: import("../application/role.gateway").SaveRoleCommand) => ({
  name: command.name,
  ...(command.description ? { description: command.description } : {}),
  companyType: command.companyType,
  isActive: command.active,
  featuresId: [...command.featureIds],
});

const toUserParams = (query: UserAccountQuery): Record<string, unknown> => ({
  ...(query.search ? { smartSearch: query.search } : {}),
  ...(query.status ? { status: query.status } : {}),
  ...(query.role ? { role: query.role } : {}),
  page: query.pageIndex,
  size: query.pageSize,
  ...(query.sort ? { sortBy: query.sort.field, sortDir: query.sort.direction.toUpperCase() } : {}),
});

const toUserPayload = (command: SaveUserAccountCommand) => ({
  fullName: command.fullName,
  username: command.username,
  ...(command.password ? { password: command.password } : {}),
  role: command.roleId,
  ...(command.email ? { email: command.email } : {}),
  ...(command.phone ? { phone: command.phone } : {}),
  loginMethod: command.loginMethod,
  ...(command.organization ? { organization: command.organization } : {}),
  ...(command.department ? { department: command.department } : {}),
  ...(command.position ? { position: command.position } : {}),
});

const toOwnProfilePayload = (command: UpdateOwnProfileCommand) => ({
  fullName: command.fullName,
  ...(command.email ? { email: command.email } : {}),
  ...(command.phone ? { phone: command.phone } : {}),
  ...(command.organization ? { organization: command.organization } : {}),
  ...(command.department ? { department: command.department } : {}),
  ...(command.position ? { position: command.position } : {}),
  ...(command.pictureUrl ? { pictUrl: command.pictureUrl } : {}),
});

export function createAccessControlHttpGateway(
  client: AccessControlHttpClient
): RoleGateway & FeatureCatalogGateway & UserAccountGateway & OwnProfileGateway {
  return {
    async listRoles(query) {
      return execute(async () => {
        const response = await client.get(ROLES_ENDPOINT, { params: toRoleParams(query) });
        return toRolePage(response.data);
      });
    },
    async listRoleFeatureGrants(roleId) {
      return execute(async () => {
        const response = await client.get(`${ROLES_ENDPOINT}/features/${roleId}`);
        return toFeatureGrants(response.data);
      });
    },
    async createRole(command) {
      await execute(() => client.post(ROLES_ENDPOINT, toRolePayload(command)));
    },
    async updateRole(roleId, command) {
      await execute(() => client.put(`${ROLES_ENDPOINT}/${roleId}`, toRolePayload(command)));
    },
    async deleteRole(roleId) {
      await execute(() => client.delete(`${ROLES_ENDPOINT}/${roleId}`));
    },
    async toggleRoleStatus(roleId) {
      await execute(() => client.put(`${ROLES_ENDPOINT}/status/${roleId}`));
    },
    async listFeatureGroups() {
      return execute(async () => {
        const response = await client.get(FEATURE_GROUPS_ENDPOINT);
        return toFeatureGroups(response.data);
      });
    },
    async listUserAccounts(query) {
      return execute(async () => {
        const response = await client.get(USERS_ENDPOINT, { params: toUserParams(query) });
        return toUserAccountPage(response.data);
      });
    },
    async createUserAccount(command) {
      await execute(() => client.post(USERS_ENDPOINT, toUserPayload(command)));
    },
    async updateUserAccount(userId, command) {
      await execute(() => client.put(`${USERS_ENDPOINT}/${userId}`, toUserPayload(command)));
    },
    async deleteUserAccount(userId) {
      await execute(() => client.delete(`${USERS_ENDPOINT}/${userId}`));
    },
    async toggleUserAccountStatus(userId) {
      await execute(() => client.put(`${USERS_ENDPOINT}/status/${userId}`));
    },
    async getOwnProfile() {
      return execute(async () => {
        const response = await client.get(OWN_PROFILE_ENDPOINT);
        return toOwnProfile(response.data);
      });
    },
    async updateOwnProfile(command) {
      return execute(async () => {
        const response = await client.put(OWN_PROFILE_ENDPOINT, toOwnProfilePayload(command));
        return toOwnProfile(response.data);
      });
    },
  };
}
