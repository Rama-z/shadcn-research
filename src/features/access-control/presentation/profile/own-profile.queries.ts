import { useQuery } from "@tanstack/react-query";

import { ownProfileGateway } from "../../composition";

export const ownProfileKeys = {
  detail: () => ["access-control", "own-profile"] as const,
};

export function useOwnProfile() {
  return useQuery({
    queryKey: ownProfileKeys.detail(),
    queryFn: () => ownProfileGateway.getOwnProfile(),
  });
}
