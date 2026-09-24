import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  SaveUserAccountCommand,
  UserAccountRepository,
} from "../../domain/repositories/user-account.repository";
import { roleKeys } from "../queries/role.queries";
import { userAccountKeys } from "../queries/user-account.queries";
import type { MutationFeedback } from "./mutation-feedback";

export function createUserAccountMutations(repository: UserAccountRepository) {
  return function useUserAccountMutations(feedback: MutationFeedback) {
    const queryClient = useQueryClient();
    const invalidateAffectedLists = () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: userAccountKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: roleKeys.lists() }),
      ]);

    const create = useMutation({
      mutationFn: (command: SaveUserAccountCommand) => repository.createUserAccount(command),
      onSuccess: async () => {
        feedback.success("User created");
        await invalidateAffectedLists();
      },
      onError: (error) => feedback.error(error, "Failed to create user"),
    });
    const update = useMutation({
      mutationFn: ({ id, command }: { id: string; command: SaveUserAccountCommand }) =>
        repository.updateUserAccount(id, command),
      onSuccess: async () => {
        feedback.success("User updated");
        await invalidateAffectedLists();
      },
      onError: (error) => feedback.error(error, "Failed to update user"),
    });
    const toggleStatus = useMutation({
      mutationFn: (id: string) => repository.toggleUserAccountStatus(id),
      onSuccess: async () => {
        feedback.success("User status updated");
        await invalidateAffectedLists();
      },
      onError: (error) => feedback.error(error, "Failed to update user status"),
    });
    const remove = useMutation({
      mutationFn: (id: string) => repository.deleteUserAccount(id),
      onSuccess: async () => {
        feedback.success("User deleted");
        await invalidateAffectedLists();
      },
      onError: (error) => feedback.error(error, "Failed to delete user"),
    });

    return { create, update, toggleStatus, remove };
  };
}
