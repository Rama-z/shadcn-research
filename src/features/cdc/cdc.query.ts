import { queryOptions } from "@tanstack/react-query";

import {
  getCdcConnectorConfig,
  getCdcConnectorDetails,
  getCdcConnectorStatus,
  getCdcConnectors,
} from "./cdc.api";
import type {
  TCdcConnectorConfigParams,
  TCdcConnectorDetailsParams,
  TCdcConnectorStatusParams,
} from "./cdc.types";

export const cdcKeys = {
  all: ["cdc"] as const,
  connectors: () => [...cdcKeys.all, "connectors"] as const,
  connectorDetails: (params: TCdcConnectorDetailsParams) =>
    [...cdcKeys.all, "connector-details", params.connector, params.connectUrl] as const,
  connectorDetailsAll: () => [...cdcKeys.all, "connector-details"] as const,
  connectorConfig: (params: TCdcConnectorConfigParams) =>
    [...cdcKeys.all, "connector-config", params.name, params.connectUrl] as const,
  connectorStatus: (params: TCdcConnectorStatusParams) =>
    [...cdcKeys.all, "connector-status", params.name, params.connectUrl] as const,
  connectorStatuses: (name: string) => [...cdcKeys.all, "connector-status", name] as const,
};

export function cdcConnectorsQueryOptions() {
  return queryOptions({
    queryKey: cdcKeys.connectors(),
    queryFn: getCdcConnectors,
  });
}

export function cdcConnectorDetailsQueryOptions(params: TCdcConnectorDetailsParams) {
  return queryOptions({
    queryKey: cdcKeys.connectorDetails(params),
    queryFn: () => getCdcConnectorDetails(params),
  });
}

export function cdcConnectorConfigQueryOptions(params: TCdcConnectorConfigParams) {
  return queryOptions({
    queryKey: cdcKeys.connectorConfig(params),
    queryFn: () => getCdcConnectorConfig(params),
    // Edit forms must reflect the current connector configuration every time they are opened.
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function cdcConnectorStatusQueryOptions(params: TCdcConnectorStatusParams) {
  return queryOptions({
    queryKey: cdcKeys.connectorStatus(params),
    queryFn: () => getCdcConnectorStatus(params),
    // Runtime status can change outside of this query, so it must not inherit
    // the app-wide five-minute stale window.
    staleTime: 0,
  });
}
