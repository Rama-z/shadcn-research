import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { UserAccountQuery } from "../../application/user-account.gateway";
import { roleGateway, userAccountGateway } from "../../composition";
import { roleKeys } from "../roles/role.queries";

export const userAccountKeys = {
  all: ["access-control", "user-accounts"] as const,
  lists: () => [...userAccountKeys.all, "list"] as const,
  list: (query: UserAccountQuery) => [...userAccountKeys.lists(), query] as const,
};

export function useUserAccounts(query: UserAccountQuery) {
  return useQuery({
    queryKey: userAccountKeys.list(query),
    queryFn: () => userAccountGateway.listUserAccounts(query),
    placeholderData: keepPreviousData,
  });
}

export function useAssignableRoles() {
  const query = { pageIndex: 0, pageSize: 100, sort: { field: "name", direction: "asc" } } as const;
  return useQuery({
    queryKey: roleKeys.list(query),
    queryFn: () => roleGateway.listRoles(query),
  });
}
