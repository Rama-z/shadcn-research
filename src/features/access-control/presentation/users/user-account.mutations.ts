import { createUserAccountMutations } from "../../application/mutations/user-account.mutations";
import { userAccountRepository } from "../../composition";
import { mutationFeedback } from "../mutation-feedback";

const useUserAccountMutationsWithFeedback = createUserAccountMutations(userAccountRepository);

export function useUserAccountMutations() {
  return useUserAccountMutationsWithFeedback(mutationFeedback);
}
