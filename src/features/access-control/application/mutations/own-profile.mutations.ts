import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  OwnProfileRepository,
  UpdateOwnProfileCommand,
} from "../../domain/repositories/own-profile.repository";
import { updateOwnProfile, type PrincipalProfileSyncPort } from "../update-own-profile";
import { ownProfileKeys } from "../queries/own-profile.queries";
import type { MutationFeedback } from "./mutation-feedback";

export function createOwnProfileMutations(repository: OwnProfileRepository) {
  return function useOwnProfileMutation(
    principalSync: PrincipalProfileSyncPort,
    feedback: MutationFeedback
  ) {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: (command: UpdateOwnProfileCommand) =>
        updateOwnProfile(repository, principalSync, command),
      onSuccess: (profile) => {
        queryClient.setQueryData(ownProfileKeys.detail(), profile);
        feedback.success("Profile updated");
      },
      onError: (error) => feedback.error(error, "Failed to update profile"),
    });
  };
}
