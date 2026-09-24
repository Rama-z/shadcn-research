import { createRoleMutations } from "../../application/mutations/role.mutations";
import { roleRepository } from "../../composition";
import { mutationFeedback } from "../mutation-feedback";

const useRoleMutationsWithFeedback = createRoleMutations(roleRepository);

export function useRoleMutations() {
  return useRoleMutationsWithFeedback(mutationFeedback);
}
