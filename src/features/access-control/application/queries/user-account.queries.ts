import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { RoleRepository } from "../../domain/repositories/role.repository";
import type {
  UserAccountQuery,
  UserAccountRepository,
} from "../../domain/repositories/user-account.repository";
import { roleKeys } from "./role.queries";

export const userAccountKeys = {
  all: ["access-control", "user-accounts"] as const,
  lists: () => [...userAccountKeys.all, "list"] as const,
  list: (query: UserAccountQuery) => [...userAccountKeys.lists(), query] as const,
};

export function createUserAccountQueries(users: UserAccountRepository, roles: RoleRepository) {
  return {
    useUserAccounts(query: UserAccountQuery) {
      return useQuery({
        queryKey: userAccountKeys.list(query),
        queryFn: () => users.listUserAccounts(query),
        placeholderData: keepPreviousData,
      });
    },
    useAssignableRoles() {
      const query = {
        pageIndex: 0,
        pageSize: 100,
        sort: { field: "name", direction: "asc" },
      } as const;
      return useQuery({
        queryKey: roleKeys.list(query),
        queryFn: () => roles.listRoles(query),
      });
    },
  };
}
