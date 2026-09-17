import type { CdcKafkaSaveCommand } from "../domain/cdc-kafka";

export interface CdcKafkaGateway {
  save(command: CdcKafkaSaveCommand, signal?: AbortSignal): Promise<void>;
  hasDestination(name: string, signal?: AbortSignal): Promise<boolean>;
}
