import type { CdcSourceAvailabilityKind, CdcSourceSaveCommand } from "../domain/cdc-source";
import type { CdcSourceGateway } from "./cdc-source.gateway";

export type CdcSourceFailureKind =
  "validation" | "rejected" | "forbidden" | "not-found" | "transient" | "contract";

export class CdcSourceFailure extends Error {
  readonly kind: CdcSourceFailureKind;

  constructor(kind: CdcSourceFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CdcSourceFailure";
    this.kind = kind;
  }
}

export function createCdcSourceCommands(gateway: CdcSourceGateway) {
  return {
    async loadDraft(name: string, signal?: AbortSignal) {
      return gateway.loadDraft(requireName(name), signal);
    },

    async checkAvailability(request: {
      readonly kind: CdcSourceAvailabilityKind;
      readonly name: string;
      readonly signal?: AbortSignal;
    }) {
      return gateway.checkAvailability({ ...request, name: requireName(request.name) });
    },

    async save(command: CdcSourceSaveCommand, signal?: AbortSignal) {
      return gateway.save({ ...command, name: requireName(command.name) }, signal);
    },
  };
}

function requireName(name: string) {
  const normalizedName = name.trim();
  if (!normalizedName) {
    throw new CdcSourceFailure("validation", "Source connector name is required.");
  }
  return normalizedName;
}
