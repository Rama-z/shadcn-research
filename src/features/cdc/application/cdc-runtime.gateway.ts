import type { ConnectorCommand, ConnectorRuntimeStatus } from "../domain/cdc-runtime";

export interface ConnectorTarget {
  readonly name: string;
  readonly connectUrl?: string;
}

export interface ConnectorCommandRequest {
  readonly action: ConnectorCommand;
  readonly target: ConnectorTarget;
}

export interface CdcRuntimeStatusGateway {
  getStatus(target: ConnectorTarget): Promise<ConnectorRuntimeStatus>;
}

export interface CdcConnectorCommandGateway {
  execute(command: ConnectorCommandRequest): Promise<void>;
}

export function normalizeConnectorTarget(target: ConnectorTarget): ConnectorTarget {
  const name = target.name.trim();
  const connectUrl = target.connectUrl?.trim();

  return {
    name,
    ...(connectUrl ? { connectUrl } : {}),
  };
}
