import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { cdcSourceCommands } from "../composition";
import type { CdcSourceAvailabilityKind, CdcSourceSaveCommand } from "../domain/cdc-source";
import type { TCdcAvailabilityStatus } from "./cdc-form.types";
import { cdcKeys } from "./cdc.keys";
import { cdcSourceQueries } from "./cdc-source.queries";

export function useCdcSourceDraft(name: string, enabled: boolean) {
  return useQuery({
    ...cdcSourceQueries.draft(name),
    enabled: enabled && Boolean(name.trim()),
  });
}

export function useCdcSourceSaveMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (command: CdcSourceSaveCommand) => cdcSourceCommands.save(command),
    async onSuccess() {
      await wait(1000);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() }),
      ]);
    },
  });
}

export function useCdcSourceAvailabilityStatus(
  kind: CdcSourceAvailabilityKind,
  name: string,
  enabled: boolean
): TCdcAvailabilityStatus {
  const normalizedName = name.trim();
  const [result, setResult] = useState<{
    name: string;
    status: TCdcAvailabilityStatus;
  }>({ name: "", status: "idle" });

  useEffect(() => {
    const controller = new AbortController();
    const delay = enabled && normalizedName ? 500 : 0;
    const timeout = window.setTimeout(() => {
      if (!enabled || !normalizedName) {
        setResult({ name: "", status: "idle" });
        return;
      }

      setResult({ name: normalizedName, status: "checking" });
      void cdcSourceCommands
        .checkAvailability({ kind, name: normalizedName, signal: controller.signal })
        .then((available) => {
          if (!controller.signal.aborted) {
            setResult({
              name: normalizedName,
              status: available ? "available" : "unavailable",
            });
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult({ name: normalizedName, status: "error" });
        });
    }, delay);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [enabled, kind, normalizedName]);

  if (!enabled || !normalizedName) return "idle";
  return result.name === normalizedName ? result.status : "checking";
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
