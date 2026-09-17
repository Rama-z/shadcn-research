import type {
  CdcDatabaseDestinationSaveCommand,
  CdcDestinationDraft,
} from "../domain/cdc-destination";

export interface CdcDatabaseDestinationGateway {
  loadDraft(name: string, signal?: AbortSignal): Promise<CdcDestinationDraft>;
  save(command: CdcDatabaseDestinationSaveCommand, signal?: AbortSignal): Promise<void>;
}
