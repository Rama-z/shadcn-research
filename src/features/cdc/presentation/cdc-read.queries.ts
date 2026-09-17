import { queryOptions } from "@tanstack/react-query";

import type { CdcReadGateway, ConnectorLineageQuery } from "../application/cdc-read.gateway";
import { normalizeConnectorLineageQuery } from "../application/cdc-read.gateway";
import { CdcReadFailure } from "../application/cdc-read.failure";
import { cdcReadGateway } from "../composition";
import { cdcKeys } from "./cdc.keys";

export function createCdcReadQueries(gateway: CdcReadGateway) {
  return {
    relationships: () =>
      queryOptions({
        queryKey: cdcKeys.connectors(),
        queryFn: () => gateway.listRelationships(),
        retry: shouldRetryCdcReadQuery,
      }),
    lineage: (query: ConnectorLineageQuery) => {
      const normalized = normalizeConnectorLineageQuery(query);
      return queryOptions({
        queryKey: cdcKeys.connectorDetails(normalized),
        queryFn: () => gateway.getLineage(normalized),
        retry: shouldRetryCdcReadQuery,
      });
    },
  };
}

export function shouldRetryCdcReadQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof CdcReadFailure && error.kind === "transient";
}

export const cdcReadQueries = createCdcReadQueries(cdcReadGateway);
