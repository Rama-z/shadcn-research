import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/app/auth";
import type { UpdateOwnProfileCommand } from "../../application/own-profile.gateway";
import { updateOwnProfile } from "../../application/update-own-profile";
import { ownProfileGateway } from "../../composition";
import { ownProfileKeys } from "./own-profile.queries";

const messageOf = (error: unknown) =>
  error instanceof Error && error.message.trim() ? error.message : "Failed to update profile";

export function useOwnProfileMutation() {
  const queryClient = useQueryClient();
  const { principal, replacePrincipal } = useAuth();

  return useMutation({
    mutationFn: (command: UpdateOwnProfileCommand) =>
      updateOwnProfile(
        ownProfileGateway,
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
        command
      ),
    onSuccess: (profile) => {
      queryClient.setQueryData(ownProfileKeys.detail(), profile);
      toast.success("Profile updated");
    },
    onError: (error) => toast.error(messageOf(error)),
  });
}
