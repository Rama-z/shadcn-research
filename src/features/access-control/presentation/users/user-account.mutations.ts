import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { SaveUserAccountCommand } from "../../application/user-account.gateway";
import { userAccountGateway } from "../../composition";
import { roleKeys } from "../roles/role.queries";
import { userAccountKeys } from "./user-account.queries";

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message.trim() ? error.message : fallback;

export function useUserAccountMutations() {
  const queryClient = useQueryClient();
  const invalidateAffectedLists = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: userAccountKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() }),
    ]);

  const create = useMutation({
    mutationFn: (command: SaveUserAccountCommand) => userAccountGateway.createUserAccount(command),
    onSuccess: async () => {
      toast.success("User created");
      await invalidateAffectedLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to create user")),
  });
  const update = useMutation({
    mutationFn: ({ id, command }: { id: string; command: SaveUserAccountCommand }) =>
      userAccountGateway.updateUserAccount(id, command),
    onSuccess: async () => {
      toast.success("User updated");
      await invalidateAffectedLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to update user")),
  });
  const toggleStatus = useMutation({
    mutationFn: (id: string) => userAccountGateway.toggleUserAccountStatus(id),
    onSuccess: async () => {
      toast.success("User status updated");
      await invalidateAffectedLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to update user status")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => userAccountGateway.deleteUserAccount(id),
    onSuccess: async () => {
      toast.success("User deleted");
      await invalidateAffectedLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to delete user")),
  });

  return { create, update, toggleStatus, remove };
}
