import type { ConnectorLineage, ConnectorRelationship } from "../domain/cdc-read-model";

export interface ConnectorLineageQuery {
  readonly connector: string;
  readonly connectUrl?: string;
}

export interface CdcReadGateway {
  listRelationships(): Promise<readonly ConnectorRelationship[]>;
  getLineage(query: ConnectorLineageQuery): Promise<ConnectorLineage>;
}

export function normalizeConnectorLineageQuery(
  query: ConnectorLineageQuery
): ConnectorLineageQuery {
  const connector = query.connector.trim();
  const connectUrl = query.connectUrl?.trim();

  return {
    connector,
    ...(connectUrl ? { connectUrl } : {}),
  };
}
