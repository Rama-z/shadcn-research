import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { cdcDatabaseDestinationCommands } from "../composition";
import type { CdcDatabaseDestinationSaveCommand } from "../domain/cdc-destination";
import { cdcKeys } from "./cdc.keys";

export function useCdcDatabaseDestinationSaveMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (command: CdcDatabaseDestinationSaveCommand) =>
      cdcDatabaseDestinationCommands.save(command),
    async onSuccess() {
      await wait(1000);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() }),
      ]);
    },
  });
}

export function useCdcDestinationDraft(name: string, enabled = true) {
  return useQuery({
    queryKey: cdcKeys.destinationDraft(name),
    queryFn: ({ signal }) => cdcDatabaseDestinationCommands.loadDraft(name, signal),
    enabled: enabled && Boolean(name.trim()),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
