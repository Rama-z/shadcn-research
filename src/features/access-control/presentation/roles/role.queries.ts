import { createRoleQueries } from "../../application/queries/role.queries";
import { featureCatalogRepository, roleRepository } from "../../composition";

export { roleKeys, featureCatalogKeys } from "../../application/queries/role.queries";

export const { useRoles, useRoleFeatureGrants, useFeatureGroups } = createRoleQueries(
  roleRepository,
  featureCatalogRepository
);
