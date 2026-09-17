import { CdcReadFailure } from "../application/cdc-read.failure";
import type {
  ConnectorLineage,
  ConnectorLineageNodeKind,
  ConnectorRelationship,
} from "../domain/cdc-read-model";
import {
  connectorLineageEnvelopeSchema,
  connectorRelationshipEnvelopeSchema,
  type ConnectorLineageDto,
} from "./cdc-read.dto";

export function toConnectorRelationships(payload: unknown): readonly ConnectorRelationship[] {
  const result = connectorRelationshipEnvelopeSchema.safeParse(payload);
  if (!result.success) throw contractFailure(result.error);
  if (!result.data.success) {
    throw new CdcReadFailure("transient", "Unable to load CDC connectors.");
  }

  const occurrences = new Map<string, number>();

  return (result.data.data ?? []).map((entry) => {
    const sourceName = firstValue(
      entry.sourceConnectorName,
      entry.source_connector_name,
      entry.connectorSourceName
    );
    const destinationName = firstValue(
      entry.destinationConnectorName,
      entry.destination_connector_name,
      entry.connectorDestinationName,
      entry.connector_name_destination
    );

    if (!sourceName && !destinationName) {
      throw new CdcReadFailure(
        "contract",
        "CDC connector relationship is missing both connector names."
      );
    }

    const sourceType = firstValue(entry.source, entry.sourceType, entry.source_type);
    const destinationType = firstValue(entry.destinationType, entry.destination_type);
    const topic = firstValue(entry.topicKafka, entry.topic_kafka, entry.topic);
    const baseId = [sourceName, destinationName, topic].map(normalizeIdentityPart).join("--");
    const occurrence = (occurrences.get(baseId) ?? 0) + 1;
    occurrences.set(baseId, occurrence);

    return {
      id: occurrence === 1 ? baseId : `${baseId}--${occurrence}`,
      source: sourceName ? { name: sourceName, type: sourceType } : null,
      destination: destinationName ? { name: destinationName, type: destinationType } : null,
      topic,
      status: firstValue(entry.connectorStatus, entry.connector_status, entry.status) ?? "unknown",
    };
  });
}

export function toConnectorLineage(payload: unknown): ConnectorLineage {
  const result = connectorLineageEnvelopeSchema.safeParse(payload);
  if (!result.success) throw contractFailure(result.error);
  if (!result.data.success || !result.data.data) {
    throw new CdcReadFailure("not-found", "CDC connector lineage was not found.");
  }

  validateLineageGraph(result.data.data);

  return {
    connectorName: result.data.data.connectorName,
    type: result.data.data.type,
    status: result.data.data.status,
    nodes: result.data.data.nodes.map((node) => ({
      id: node.id,
      label: node.label,
      kind: toNodeKind(node.type),
      rawType: node.type,
      layer: node.layer,
      status: node.status,
      databaseType: node.dbType,
      ip: node.ip,
      databaseIncludeList: node.databaseIncludeList,
      schemaIncludeList: node.schemaIncludeList,
      tableIncludeList: node.tableIncludeList,
      topics: node.topics,
    })),
    edges: result.data.data.edges,
  };
}

function validateLineageGraph(lineage: ConnectorLineageDto) {
  const nodeIds = new Set<string>();
  for (const node of lineage.nodes) {
    if (nodeIds.has(node.id)) {
      throw new CdcReadFailure("contract", "CDC lineage contains a duplicate node identity.");
    }
    nodeIds.add(node.id);
  }

  for (const edge of lineage.edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      throw new CdcReadFailure("contract", "CDC lineage contains an edge without a valid node.");
    }
  }
}

function firstValue(...values: Array<string | null | undefined>) {
  return values.find((value) => value?.trim())?.trim() ?? null;
}

function normalizeIdentityPart(value: string | null) {
  if (!value) return "none";
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "none"
  );
}

function toNodeKind(type: string): ConnectorLineageNodeKind {
  const normalized = type.trim().toLowerCase();
  if (normalized === "source") return "source";
  if (normalized === "sink" || normalized === "destination") return "sink";
  return "unknown";
}

function contractFailure(cause: unknown) {
  return new CdcReadFailure("contract", "CDC response did not match the expected contract.", {
    cause,
  });
}
