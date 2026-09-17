import axios from "axios";

import type {
  CdcConnectorCommandGateway,
  CdcRuntimeStatusGateway,
  ConnectorCommandRequest,
} from "../application/cdc-runtime.gateway";
import { normalizeConnectorTarget } from "../application/cdc-runtime.gateway";
import { CdcRuntimeFailure } from "../application/cdc-runtime.failure";
import {
  assertSuccessfulConnectorCommand,
  toConnectorRuntimeStatus,
} from "./cdc-runtime.mapper";

const CDC_CONNECTOR_ENDPOINT = "/cdc/api/connectors";

export interface CdcRuntimeHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
  request(config: {
    method: "put" | "post" | "delete";
    url: string;
    params?: Record<string, unknown>;
  }): Promise<{ data: unknown }>;
}

export type CdcRuntimeGateway = CdcRuntimeStatusGateway & CdcConnectorCommandGateway;

export function createCdcRuntimeHttpGateway(httpClient: CdcRuntimeHttpClient): CdcRuntimeGateway {
  return {
    async getStatus(target) {
      const normalizedTarget = normalizeConnectorTarget(target);

      try {
        const response = await httpClient.get(
          `${CDC_CONNECTOR_ENDPOINT}/${encodeURIComponent(normalizedTarget.name)}/status`,
          { params: toConnectUrlParams(normalizedTarget.connectUrl) }
        );
        return toConnectorRuntimeStatus(response.data);
      } catch (error) {
        throw toCdcRuntimeFailure(error);
      }
    },

    async execute(command) {
      const normalizedTarget = normalizeConnectorTarget(command.target);

      try {
        const response = await httpClient.request({
          method: commandMethod(command.action),
          url: commandUrl(normalizedTarget.name, command),
          params: toConnectUrlParams(normalizedTarget.connectUrl),
        });
        assertSuccessfulConnectorCommand(response.data);
      } catch (error) {
        throw toCdcRuntimeFailure(error);
      }
    },
  };
}

function commandMethod(action: ConnectorCommandRequest["action"]) {
  if (action === "restart") return "post" as const;
  if (action === "delete") return "delete" as const;
  return "put" as const;
}

function commandUrl(name: string, command: ConnectorCommandRequest) {
  const connectorUrl = `${CDC_CONNECTOR_ENDPOINT}/${encodeURIComponent(name)}`;
  return command.action === "delete" ? connectorUrl : `${connectorUrl}/${command.action}`;
}

function toConnectUrlParams(connectUrl?: string) {
  return connectUrl ? { connect_url: connectUrl } : undefined;
}

function toCdcRuntimeFailure(error: unknown) {
  if (error instanceof CdcRuntimeFailure) return error;

  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) {
      return new CdcRuntimeFailure("forbidden", "CDC request was forbidden.", { cause: error });
    }
    if (error.response?.status === 404) {
      return new CdcRuntimeFailure("not-found", "CDC connector was not found.", {
        cause: error,
      });
    }
  }

  return new CdcRuntimeFailure("transient", "CDC request failed.", { cause: error });
}
