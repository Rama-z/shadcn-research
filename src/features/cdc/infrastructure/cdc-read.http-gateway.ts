import axios from "axios";

import type { CdcReadGateway } from "../application/cdc-read.gateway";
import { normalizeConnectorLineageQuery } from "../application/cdc-read.gateway";
import { CdcReadFailure } from "../application/cdc-read.failure";
import { toConnectorLineage, toConnectorRelationships } from "./cdc-read.mapper";

const CDC_ENDPOINT = "/cdc/api";

export interface CdcReadHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export function createCdcReadHttpGateway(httpClient: CdcReadHttpClient): CdcReadGateway {
  return {
    async listRelationships() {
      try {
        const response = await httpClient.get(`${CDC_ENDPOINT}/lineage/table`, {
          params: undefined,
        });
        return toConnectorRelationships(response.data);
      } catch (error) {
        throw toCdcReadFailure(error);
      }
    },

    async getLineage(query) {
      const normalizedQuery = normalizeConnectorLineageQuery(query);
      try {
        const response = await httpClient.get(`${CDC_ENDPOINT}/lineage/connector-details`, {
          params: {
            connector: normalizedQuery.connector,
            ...(normalizedQuery.connectUrl ? { connect_url: normalizedQuery.connectUrl } : {}),
          },
        });
        return toConnectorLineage(response.data);
      } catch (error) {
        throw toCdcReadFailure(error);
      }
    },
  };
}

function toCdcReadFailure(error: unknown) {
  if (error instanceof CdcReadFailure) return error;

  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) {
      return new CdcReadFailure("forbidden", "CDC request was forbidden.", { cause: error });
    }
    if (error.response?.status === 404) {
      return new CdcReadFailure("not-found", "CDC connector lineage was not found.", {
        cause: error,
      });
    }
  }

  return new CdcReadFailure("transient", "CDC request failed.", { cause: error });
}
