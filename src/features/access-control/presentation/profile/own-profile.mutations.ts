import { useAuth } from "@/app/auth";

import { createOwnProfileMutations } from "../../application/mutations/own-profile.mutations";
import { ownProfileRepository } from "../../composition";
import { mutationFeedback } from "../mutation-feedback";

const useOwnProfileMutationWithFeedback = createOwnProfileMutations(ownProfileRepository);

export function useOwnProfileMutation() {
  const { principal, replacePrincipal } = useAuth();

  return useOwnProfileMutationWithFeedback(
    {
      syncPersonalProfile: (fields) => {
        if (!principal) return;
        replacePrincipal({
          ...principal,
          fullname: fields.fullName,
          fullName: fields.fullName,
          email: fields.email,
          phone: fields.phone,
          organization: fields.organization,
          department: fields.department,
          position: fields.position,
          pictUrl: fields.pictureUrl,
        });
      },
    },
    mutationFeedback
  );
}
