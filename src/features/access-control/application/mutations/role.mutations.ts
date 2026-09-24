import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { RoleRepository, SaveRoleCommand } from "../../domain/repositories/role.repository";
import { roleKeys } from "../queries/role.queries";
import type { MutationFeedback } from "./mutation-feedback";

export function createRoleMutations(repository: RoleRepository) {
  return function useRoleMutations(feedback: MutationFeedback) {
    const queryClient = useQueryClient();
    const invalidateLists = () => queryClient.invalidateQueries({ queryKey: roleKeys.lists() });

    const create = useMutation({
      mutationFn: (command: SaveRoleCommand) => repository.createRole(command),
      onSuccess: async () => {
        feedback.success("Role created");
        await invalidateLists();
      },
      onError: (error) => feedback.error(error, "Failed to create role"),
    });
    const update = useMutation({
      mutationFn: ({ id, command }: { id: number; command: SaveRoleCommand }) =>
        repository.updateRole(id, command),
      onSuccess: async (_data, variables) => {
        feedback.success("Role updated");
        await Promise.all([
          invalidateLists(),
          queryClient.invalidateQueries({ queryKey: roleKeys.grants(variables.id) }),
        ]);
      },
      onError: (error) => feedback.error(error, "Failed to update role"),
    });
    const remove = useMutation({
      mutationFn: (id: number) => repository.deleteRole(id),
      onSuccess: async () => {
        feedback.success("Role deleted");
        await invalidateLists();
      },
      onError: (error) => feedback.error(error, "Failed to delete role"),
    });
    const toggleStatus = useMutation({
      mutationFn: (id: number) => repository.toggleRoleStatus(id),
      onSuccess: async () => {
        feedback.success("Role status updated");
        await invalidateLists();
      },
      onError: (error) => feedback.error(error, "Failed to update role status"),
    });

    return { create, update, remove, toggleStatus };
  };
}
