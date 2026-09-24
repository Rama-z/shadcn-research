import type { Role } from "../role";
import type { FeatureGrant } from "../feature";
import type { Page } from "../page";

export type RoleSortField =
  "name" | "description" | "featureCount" | "assignedUsers" | "status" | "lastModifiedDate";

export interface RoleQuery {
  readonly search?: string;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly sort?: {
    readonly field: RoleSortField;
    readonly direction: "asc" | "desc";
  };
}

export interface SaveRoleCommand {
  readonly name: string;
  readonly description?: string;
  readonly companyType: string;
  readonly active: boolean;
  readonly featureIds: readonly number[];
}

export interface RoleRepository {
  listRoles(query: RoleQuery): Promise<Page<Role>>;
  listRoleFeatureGrants(roleId: number): Promise<readonly FeatureGrant[]>;
  createRole(command: SaveRoleCommand): Promise<void>;
  updateRole(roleId: number, command: SaveRoleCommand): Promise<void>;
  deleteRole(roleId: number): Promise<void>;
  toggleRoleStatus(roleId: number): Promise<void>;
}
