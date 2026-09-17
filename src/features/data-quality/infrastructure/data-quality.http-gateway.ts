import axios from "axios";

import type { DataQualityGateway, DataQualityListQuery } from "../application/data-quality.gateway";
import { DataQualityFailure } from "../application/data-quality.failure";
import { toDataQualityPage, toDataQualityRegions } from "./data-quality.mapper";

const DATA_QUALITY_ENDPOINT = "/data-quality/api/v1";

export interface DataQualityHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export function createDataQualityHttpGateway(
  httpClient: DataQualityHttpClient
): DataQualityGateway {
  return {
    async list(query) {
      try {
        const response = await httpClient.get(`${DATA_QUALITY_ENDPOINT}/${query.kind}`, {
          params: toDataQualityApiParams(query),
        });
        return toDataQualityPage(query.kind, response.data);
      } catch (error) {
        throw toDataQualityFailure(error);
      }
    },

    async listRegions() {
      try {
        const response = await httpClient.get(`${DATA_QUALITY_ENDPOINT}/filter/region`);
        return toDataQualityRegions(response.data);
      } catch (error) {
        throw toDataQualityFailure(error);
      }
    },
  };
}

export function toDataQualityApiParams(query: DataQualityListQuery): Record<string, unknown> {
  return {
    page: query.pageIndex,
    size: query.pageSize,
    smartSearch: query.search,
    sortBy: query.sort?.field ?? "",
    sortDir: query.sort?.direction.toUpperCase() ?? "",
    ...(query.fromTimestamp !== undefined ? { minTimestamp: query.fromTimestamp } : {}),
    ...(query.toTimestamp !== undefined ? { maxTimestamp: query.toTimestamp } : {}),
    ...Object.fromEntries(
      Object.entries(query.filters)
        .filter((entry): entry is [string, readonly string[]] => Boolean(entry[1]?.length))
        .map(([key, values]) => [key, values.join(",")])
    ),
  };
}

function toDataQualityFailure(error: unknown): DataQualityFailure {
  if (error instanceof DataQualityFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new DataQualityFailure("forbidden", "Data Quality request was forbidden.", {
      cause: error,
    });
  }

  return new DataQualityFailure("transient", "Data Quality request failed.", { cause: error });
}
