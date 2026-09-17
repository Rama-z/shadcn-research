import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ConnectorTarget } from "../application/cdc-runtime.gateway";
import { cdcConnectorCommandController } from "../composition";
import {
  getConnectorActionPolicy,
  type ConnectorCommand,
} from "../domain/cdc-runtime";
import { cdcKeys } from "./cdc.keys";
import { cdcRuntimeQueries } from "./cdc-runtime.queries";

export function useCdcConnectorStatus(target: ConnectorTarget, enabled = true) {
  return useQuery({
    ...cdcRuntimeQueries.status(target),
    enabled: enabled && Boolean(target.name.trim()),
  });
}

export function useCdcConnectorController({
  target,
  rawState,
}: {
  target: ConnectorTarget;
  rawState: string;
}) {
  const queryClient = useQueryClient();
  const policy = getConnectorActionPolicy(rawState);
  const mutation = useMutation({
    mutationFn: (action: ConnectorCommand) =>
      cdcConnectorCommandController.execute({ action, rawState, target }),
    onSuccess: async (_, action) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() }),
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectorStatuses(target.name.trim()) }),
      ]);
      toast.success(successMessage(action));
    },
  });

  const run = async (action: ConnectorCommand) => {
    try {
      await mutation.mutateAsync(action);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Failed to ${action} connector`);
      return false;
    }
  };

  return {
    policy,
    run,
    isPending: mutation.isPending,
    pendingAction: mutation.isPending ? mutation.variables : undefined,
  };
}

function successMessage(action: ConnectorCommand) {
  if (action === "pause") return "Connector paused successfully";
  if (action === "resume") return "Connector resumed successfully";
  if (action === "restart") return "Connector restart requested successfully";
  return "Connector deleted successfully";
}
