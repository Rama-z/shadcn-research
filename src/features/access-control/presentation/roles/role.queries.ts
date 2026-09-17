import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import type { RoleQuery } from "../../application/role.gateway";
import { featureCatalogGateway, roleGateway } from "../../composition";

export const roleKeys = {
  all: ["access-control", "roles"] as const,
  lists: () => [...roleKeys.all, "list"] as const,
  list: (query: RoleQuery) => [...roleKeys.lists(), query] as const,
  grants: (roleId: number) => [...roleKeys.all, "grants", roleId] as const,
};

export const featureCatalogKeys = {
  all: ["access-control", "feature-catalog"] as const,
};

export function useRoles(query: RoleQuery) {
  return useQuery(
    queryOptions({
      queryKey: roleKeys.list(query),
      queryFn: () => roleGateway.listRoles(query),
      placeholderData: keepPreviousData,
    })
  );
}

export function useRoleFeatureGrants(roleId?: number) {
  return useQuery({
    queryKey: roleKeys.grants(roleId ?? 0),
    queryFn: () => roleGateway.listRoleFeatureGrants(roleId as number),
    enabled: roleId !== undefined,
  });
}

export function useFeatureGroups() {
  return useQuery({
    queryKey: featureCatalogKeys.all,
    queryFn: () => featureCatalogGateway.listFeatureGroups(),
    staleTime: 5 * 60 * 1000,
  });
}
