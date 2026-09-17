import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { cdcKafkaCommands } from "../composition";
import { CdcKafkaFailure } from "../application/cdc-kafka.commands";
import type { CdcKafkaSaveCommand } from "../domain/cdc-kafka";
import { cdcKeys } from "./cdc.keys";

export function useCdcKafkaSaveMutation() {
  const queryClient = useQueryClient();
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const mutation = useMutation({
    async mutationFn(command: CdcKafkaSaveCommand) {
      const controller = new AbortController();
      activeRequest.current = controller;
      try {
        await cdcKafkaCommands.save(command, controller.signal);
      } finally {
        if (activeRequest.current === controller) activeRequest.current = null;
      }
    },
    async onSuccess(_data, command) {
      if (command.mode === "update") await wait(1000);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
        queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() }),
      ]);
    },
    async onError(error) {
      if (
        error instanceof CdcKafkaFailure &&
        (error.kind === "timeout" || error.kind === "confirmation-cancelled")
      ) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
          queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() }),
        ]);
      }
    },
  });

  return { ...mutation, stopConfirmation: () => activeRequest.current?.abort() };
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
