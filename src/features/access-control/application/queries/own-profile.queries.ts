import { useQuery } from "@tanstack/react-query";

import type { OwnProfileRepository } from "../../domain/repositories/own-profile.repository";

export const ownProfileKeys = {
  detail: () => ["access-control", "own-profile"] as const,
};

export function createOwnProfileQueries(repository: OwnProfileRepository) {
  return {
    useOwnProfile() {
      return useQuery({
        queryKey: ownProfileKeys.detail(),
        queryFn: () => repository.getOwnProfile(),
      });
    },
  };
}
