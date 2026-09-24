import type { RoleQuery, SaveRoleCommand } from "../../domain/repositories/role.repository";
import type { UpdateOwnProfileCommand } from "../../domain/repositories/own-profile.repository";
import type {
  SaveUserAccountCommand,
  UserAccountQuery,
} from "../../domain/repositories/user-account.repository";

const ROLES_ENDPOINT = "user/api/v1/roles";
const FEATURE_GROUPS_ENDPOINT = "user/api/v1/features/grouped";
const USERS_ENDPOINT = "user/api/v1/users";
const OWN_PROFILE_ENDPOINT = "user/api/v1/users/profile";

export interface AccessControlHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
  post(url: string, data?: unknown): Promise<{ data: unknown }>;
  put(url: string, data?: unknown): Promise<{ data: unknown }>;
  delete(url: string): Promise<{ data: unknown }>;
}

export interface AccessControlApi {
  listRoles(query: RoleQuery): Promise<unknown>;
  listRoleFeatureGrants(roleId: number): Promise<unknown>;
  createRole(command: SaveRoleCommand): Promise<void>;
  updateRole(roleId: number, command: SaveRoleCommand): Promise<void>;
  deleteRole(roleId: number): Promise<void>;
  toggleRoleStatus(roleId: number): Promise<void>;
  listFeatureGroups(): Promise<unknown>;
  listUserAccounts(query: UserAccountQuery): Promise<unknown>;
  createUserAccount(command: SaveUserAccountCommand): Promise<void>;
  updateUserAccount(userId: string, command: SaveUserAccountCommand): Promise<void>;
  deleteUserAccount(userId: string): Promise<void>;
  toggleUserAccountStatus(userId: string): Promise<void>;
  getOwnProfile(): Promise<unknown>;
  updateOwnProfile(command: UpdateOwnProfileCommand): Promise<unknown>;
}

const toRoleParams = (query: RoleQuery): Record<string, unknown> => ({
  ...(query.search ? { smartSearch: query.search } : {}),
  page: query.pageIndex,
  size: query.pageSize,
  ...(query.sort ? { sortBy: query.sort.field, sortDir: query.sort.direction.toUpperCase() } : {}),
});

const toRolePayload = (command: SaveRoleCommand) => ({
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

export function createAccessControlApi(client: AccessControlHttpClient): AccessControlApi {
  return {
    async listRoles(query) {
      return (await client.get(ROLES_ENDPOINT, { params: toRoleParams(query) })).data;
    },
    async listRoleFeatureGrants(roleId) {
      return (await client.get(`${ROLES_ENDPOINT}/features/${roleId}`)).data;
    },
    async createRole(command) {
      await client.post(ROLES_ENDPOINT, toRolePayload(command));
    },
    async updateRole(roleId, command) {
      await client.put(`${ROLES_ENDPOINT}/${roleId}`, toRolePayload(command));
    },
    async deleteRole(roleId) {
      await client.delete(`${ROLES_ENDPOINT}/${roleId}`);
    },
    async toggleRoleStatus(roleId) {
      await client.put(`${ROLES_ENDPOINT}/status/${roleId}`);
    },
    async listFeatureGroups() {
      return (await client.get(FEATURE_GROUPS_ENDPOINT)).data;
    },
    async listUserAccounts(query) {
      return (await client.get(USERS_ENDPOINT, { params: toUserParams(query) })).data;
    },
    async createUserAccount(command) {
      await client.post(USERS_ENDPOINT, toUserPayload(command));
    },
    async updateUserAccount(userId, command) {
      await client.put(`${USERS_ENDPOINT}/${userId}`, toUserPayload(command));
    },
    async deleteUserAccount(userId) {
      await client.delete(`${USERS_ENDPOINT}/${userId}`);
    },
    async toggleUserAccountStatus(userId) {
      await client.put(`${USERS_ENDPOINT}/status/${userId}`);
    },
    async getOwnProfile() {
      return (await client.get(OWN_PROFILE_ENDPOINT)).data;
    },
    async updateOwnProfile(command) {
      return (await client.put(OWN_PROFILE_ENDPOINT, toOwnProfilePayload(command))).data;
    },
  };
}
