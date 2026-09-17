import { queryOptions } from "@tanstack/react-query";

import type {
  CdcRuntimeStatusGateway,
  ConnectorTarget,
} from "../application/cdc-runtime.gateway";
import { normalizeConnectorTarget } from "../application/cdc-runtime.gateway";
import { CdcRuntimeFailure } from "../application/cdc-runtime.failure";
import { cdcRuntimeGateway } from "../composition";
import { cdcKeys } from "./cdc.keys";

export function createCdcRuntimeQueries(gateway: CdcRuntimeStatusGateway) {
  return {
    status: (target: ConnectorTarget) => {
      const normalized = normalizeConnectorTarget(target);
      return queryOptions({
        queryKey: cdcKeys.connectorStatus(normalized),
        queryFn: () => gateway.getStatus(normalized),
        retry: shouldRetryCdcRuntimeQuery,
        staleTime: 0,
      });
    },
  };
}

export function shouldRetryCdcRuntimeQuery(failureCount: number, error: Error) {
  return failureCount < 1 && error instanceof CdcRuntimeFailure && error.kind === "transient";
}

export const cdcRuntimeQueries = createCdcRuntimeQueries(cdcRuntimeGateway);
