import type { DataQualityListQuery } from "../../domain/repositories/data-quality.repository";

const DATA_QUALITY_ENDPOINT = "/data-quality/api/v1";

export interface DataQualityHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export interface DataQualityApi {
  list(query: DataQualityListQuery): Promise<unknown>;
  listRegions(): Promise<unknown>;
}

export function createDataQualityApi(httpClient: DataQualityHttpClient): DataQualityApi {
  return {
    async list(query) {
      const response = await httpClient.get(`${DATA_QUALITY_ENDPOINT}/${query.kind}`, {
        params: toDataQualityApiParams(query),
      });
      return response.data;
    },
    async listRegions() {
      const response = await httpClient.get(`${DATA_QUALITY_ENDPOINT}/filter/region`);
      return response.data;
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
