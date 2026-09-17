import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { SaveRoleCommand } from "../../application/role.gateway";
import { roleGateway } from "../../composition";
import { roleKeys } from "./role.queries";

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message.trim() ? error.message : fallback;

export function useRoleMutations() {
  const queryClient = useQueryClient();
  const invalidateLists = () => queryClient.invalidateQueries({ queryKey: roleKeys.lists() });

  const create = useMutation({
    mutationFn: (command: SaveRoleCommand) => roleGateway.createRole(command),
    onSuccess: async () => {
      toast.success("Role created");
      await invalidateLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to create role")),
  });
  const update = useMutation({
    mutationFn: ({ id, command }: { id: number; command: SaveRoleCommand }) =>
      roleGateway.updateRole(id, command),
    onSuccess: async (_data, variables) => {
      toast.success("Role updated");
      await Promise.all([
        invalidateLists(),
        queryClient.invalidateQueries({ queryKey: roleKeys.grants(variables.id) }),
      ]);
    },
    onError: (error) => toast.error(messageOf(error, "Failed to update role")),
  });
  const remove = useMutation({
    mutationFn: (id: number) => roleGateway.deleteRole(id),
    onSuccess: async () => {
      toast.success("Role deleted");
      await invalidateLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to delete role")),
  });
  const toggleStatus = useMutation({
    mutationFn: (id: number) => roleGateway.toggleRoleStatus(id),
    onSuccess: async () => {
      toast.success("Role status updated");
      await invalidateLists();
    },
    onError: (error) => toast.error(messageOf(error, "Failed to update role status")),
  });

  return { create, update, remove, toggleStatus };
}
