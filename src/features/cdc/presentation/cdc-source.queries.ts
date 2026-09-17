import { queryOptions } from "@tanstack/react-query";

import { cdcSourceCommands } from "../composition";
import { cdcKeys } from "./cdc.keys";

export const cdcSourceQueries = {
  draft(name: string) {
    const normalizedName = name.trim();
    return queryOptions({
      queryKey: cdcKeys.sourceDraft(normalizedName),
      queryFn: ({ signal }) => cdcSourceCommands.loadDraft(normalizedName, signal),
      staleTime: 0,
      refetchOnMount: "always" as const,
    });
  },
};
