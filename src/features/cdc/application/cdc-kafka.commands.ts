import type { CdcKafkaSaveCommand } from "../domain/cdc-kafka";
import type { CdcKafkaGateway } from "./cdc-kafka.gateway";

export type CdcKafkaFailureKind =
  | "validation"
  | "rejected"
  | "forbidden"
  | "transient"
  | "contract"
  | "timeout"
  | "confirmation-cancelled";

export class CdcKafkaFailure extends Error {
  constructor(
    readonly kind: CdcKafkaFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "CdcKafkaFailure";
  }
}

export function createCdcKafkaCommands(
  gateway: CdcKafkaGateway,
  delay: (milliseconds: number, signal?: AbortSignal) => Promise<void> = abortableDelay
) {
  return {
    async save(command: CdcKafkaSaveCommand, signal?: AbortSignal) {
      const name = command.name.trim();
      if (!name) throw new CdcKafkaFailure("validation", "Kafka connector name is required.");
      try {
        await gateway.save({ ...command, name }, signal);
      } catch (error) {
        if (signal?.aborted) throw confirmationCancelled();
        throw error;
      }
      if (command.mode === "update") return;

      // The server may already have accepted create. An abort only stops confirmation.
      for (let attempt = 0; attempt < 60; attempt += 1) {
        if (signal?.aborted) throw confirmationCancelled();
        try {
          if (await gateway.hasDestination(name, signal)) return;
        } catch (error) {
          if (signal?.aborted) throw confirmationCancelled();
          if (!(error instanceof CdcKafkaFailure) || error.kind !== "transient") throw error;
        }
        if (attempt === 59) break;
        try {
          await delay(1000, signal);
        } catch (error) {
          if (signal?.aborted) throw confirmationCancelled();
          throw error;
        }
      }
      throw new CdcKafkaFailure(
        "timeout",
        "Kafka connector was submitted but not confirmed within 60 seconds."
      );
    },
  };
}

function confirmationCancelled() {
  return new CdcKafkaFailure(
    "confirmation-cancelled",
    "Kafka connector was submitted, but confirmation was stopped."
  );
}

function abortableDelay(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      clearTimeout(timeout);
      reject(signal?.reason);
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}
