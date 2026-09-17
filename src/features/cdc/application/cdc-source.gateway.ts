import type {
  CdcSourceAvailabilityKind,
  CdcSourceDraft,
  CdcSourceSaveCommand,
} from "../domain/cdc-source";

export interface CdcSourceGateway {
  loadDraft(name: string, signal?: AbortSignal): Promise<CdcSourceDraft>;
  checkAvailability(request: {
    readonly kind: CdcSourceAvailabilityKind;
    readonly name: string;
    readonly signal?: AbortSignal;
  }): Promise<boolean>;
  save(command: CdcSourceSaveCommand, signal?: AbortSignal): Promise<void>;
}
