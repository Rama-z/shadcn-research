import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import type { FeatureCatalogRepository } from "../../domain/repositories/feature-catalog.repository";
import type { RoleQuery, RoleRepository } from "../../domain/repositories/role.repository";

export const roleKeys = {
  all: ["access-control", "roles"] as const,
  lists: () => [...roleKeys.all, "list"] as const,
  list: (query: RoleQuery) => [...roleKeys.lists(), query] as const,
  grants: (roleId: number) => [...roleKeys.all, "grants", roleId] as const,
};

export const featureCatalogKeys = {
  all: ["access-control", "feature-catalog"] as const,
};

export function createRoleQueries(roles: RoleRepository, catalog: FeatureCatalogRepository) {
  return {
    useRoles(query: RoleQuery) {
      return useQuery(
        queryOptions({
          queryKey: roleKeys.list(query),
          queryFn: () => roles.listRoles(query),
          placeholderData: keepPreviousData,
        })
      );
    },
    useRoleFeatureGrants(roleId?: number) {
      return useQuery({
        queryKey: roleKeys.grants(roleId ?? 0),
        queryFn: () => roles.listRoleFeatureGrants(roleId as number),
        enabled: roleId !== undefined,
      });
    },
    useFeatureGroups() {
      return useQuery({
        queryKey: featureCatalogKeys.all,
        queryFn: () => catalog.listFeatureGroups(),
        staleTime: 5 * 60 * 1000,
      });
    },
  };
}
