import { createUserAccountQueries } from "../../application/queries/user-account.queries";
import { roleRepository, userAccountRepository } from "../../composition";

export { userAccountKeys } from "../../application/queries/user-account.queries";

export const { useUserAccounts, useAssignableRoles } = createUserAccountQueries(
  userAccountRepository,
  roleRepository
);
