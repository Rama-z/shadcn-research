import type { CdcDatabaseDestinationSaveCommand } from "../domain/cdc-destination";
import type { CdcDatabaseDestinationGateway } from "./cdc-destination.gateway";

export type CdcDatabaseDestinationFailureKind =
  | "validation"
  | "rejected"
  | "forbidden"
  | "transient"
  | "contract";

export class CdcDatabaseDestinationFailure extends Error {
  readonly kind: CdcDatabaseDestinationFailureKind;

  constructor(
    kind: CdcDatabaseDestinationFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "CdcDatabaseDestinationFailure";
    this.kind = kind;
  }
}

export function createCdcDatabaseDestinationCommands(gateway: CdcDatabaseDestinationGateway) {
  return {
    async loadDraft(name: string, signal?: AbortSignal) {
      const normalizedName = name.trim();
      if (!normalizedName) {
        throw new CdcDatabaseDestinationFailure(
          "validation",
          "Destination connector name is required."
        );
      }
      return gateway.loadDraft(normalizedName, signal);
    },
    async save(command: CdcDatabaseDestinationSaveCommand, signal?: AbortSignal) {
      const name = command.name.trim();
      if (!name) {
        throw new CdcDatabaseDestinationFailure(
          "validation",
          "Destination connector name is required."
        );
      }
      await gateway.save({ ...command, name }, signal);
    },
  };
}
