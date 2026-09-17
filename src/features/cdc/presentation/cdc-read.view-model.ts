import type { ConnectorRelationship } from "../domain/cdc-read-model";

export interface CdcConnectorRow {
  readonly id: string;
  readonly source: string;
  readonly sourceConnectorName: string;
  readonly destinationType: string;
  readonly destinationConnectorName: string;
  readonly topicKafka: string;
  readonly status: string;
  readonly action: string;
}

export function toCdcConnectorRows(
  relationships: readonly ConnectorRelationship[]
): CdcConnectorRow[] {
  return relationships.map((relationship) => ({
    id: relationship.id,
    source: formatConnectorValue(relationship.source?.type),
    sourceConnectorName: relationship.source?.name ?? "-",
    destinationType: formatConnectorValue(relationship.destination?.type),
    destinationConnectorName: relationship.destination?.name ?? "-",
    topicKafka: relationship.topic ?? "-",
    status: formatConnectorValue(relationship.status),
    action: "",
  }));
}

function formatConnectorValue(value: string | null | undefined) {
  if (!value) return "-";

  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}
