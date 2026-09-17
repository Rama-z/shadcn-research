import {
  normalizeConnectorLineageQuery,
  type ConnectorLineageQuery,
} from "../application/cdc-read.gateway";
import { normalizeConnectorTarget, type ConnectorTarget } from "../application/cdc-runtime.gateway";

export const cdcKeys = {
  all: ["cdc"] as const,
  connectors: () => [...cdcKeys.all, "connectors"] as const,
  connectorDetails: (query: ConnectorLineageQuery) => {
    const normalized = normalizeConnectorLineageQuery(query);
    return [
      ...cdcKeys.all,
      "connector-details",
      normalized.connector,
      normalized.connectUrl,
    ] as const;
  },
  connectorDetailsAll: () => [...cdcKeys.all, "connector-details"] as const,
  sourceDraft: (name: string) => [...cdcKeys.all, "source-draft", name.trim()] as const,
  destinationDraft: (name: string) => [...cdcKeys.all, "destination-draft", name.trim()] as const,
  connectorStatus: (target: ConnectorTarget) => {
    const normalized = normalizeConnectorTarget(target);
    return [...cdcKeys.all, "connector-status", normalized.name, normalized.connectUrl] as const;
  },
  connectorStatuses: (name: string) => [...cdcKeys.all, "connector-status", name] as const,
};
