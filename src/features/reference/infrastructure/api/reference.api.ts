import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceFilterQuery,
  ReferenceListQuery,
} from "../../domain/repositories/reference.repository";
import type { ReferenceNetwork } from "../../domain/entities/reference-record";

const REFERENCE_ENDPOINT = "/reference/api/v1";

const networkFilterSuffixes = {
  "2g": { siteId: "site-id", neid: "ne-id", lac: "lac", ci: "ci" },
  "4g": { enodebId: "enodeb-id", neid: "ne-id", ci: "ci" },
  "5g": { gnodebId: "gnodeb-id", neid: "ne-id", ci: "ci" },
} as const;

const cmZteFilterSuffixes: Record<CmZteFilterKey, string> = {
  cellIdentity: "cell-identity",
  gbtsSiteManager: "gbts-site-manager",
  gbssFunction: "gbss-function",
  ggsmCell: "ggsn-cell",
};

export interface ReferenceHttpClient {
  get(url: string, config?: { params?: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export interface ReferenceApi {
  listNetwork<N extends ReferenceNetwork>(network: N, query: ReferenceListQuery): Promise<unknown>;
  listCmZte(query: ReferenceListQuery): Promise<unknown>;
  listNetworkFilter<N extends ReferenceNetwork>(
    network: N,
    key: ReferenceFilterKey<N>,
    query: ReferenceFilterQuery
  ): Promise<unknown>;
  listCmZteFilter(key: CmZteFilterKey, query: ReferenceFilterQuery): Promise<unknown>;
}

export function createReferenceApi(httpClient: ReferenceHttpClient): ReferenceApi {
  return {
    async listNetwork(network, query) {
      const response = await httpClient.get(`${REFERENCE_ENDPOINT}/${network}/search`, {
        params: toReferenceApiParams(query),
      });
      return response.data;
    },
    async listCmZte(query) {
      const response = await httpClient.get(`${REFERENCE_ENDPOINT}/cm-zte/search`, {
        params: toReferenceApiParams(query),
      });
      return response.data;
    },
    async listNetworkFilter(network, key, query) {
      const response = await httpClient.get(getNetworkFilterEndpoint(network, key), {
        params: toFilterApiParams(query),
      });
      return response.data;
    },
    async listCmZteFilter(key, query) {
      const response = await httpClient.get(
        `${REFERENCE_ENDPOINT}/cm-zte/${cmZteFilterSuffixes[key]}`,
        { params: toFilterApiParams(query) }
      );
      return response.data;
    },
  };
}

export function toReferenceApiParams(query: ReferenceListQuery): Record<string, unknown> {
  return {
    keyword: query.search,
    ...(query.toTimestamp !== undefined ? { date: query.toTimestamp } : {}),
    page: query.pageIndex,
    size: query.pageSize,
    ...(query.sort ? { sort: `${query.sort.field},${query.sort.direction.toUpperCase()}` } : {}),
    ...(query.fromTimestamp !== undefined ? { minTimestamp: query.fromTimestamp } : {}),
    ...(query.toTimestamp !== undefined ? { maxTimestamp: query.toTimestamp } : {}),
    ...query.filters,
  };
}

function toFilterApiParams(query: ReferenceFilterQuery) {
  return { keyword: query.search, page: query.pageIndex, size: query.pageSize };
}

function getNetworkFilterEndpoint<N extends ReferenceNetwork>(
  network: N,
  key: ReferenceFilterKey<N>
) {
  const suffix = (networkFilterSuffixes[network] as Record<string, string>)[key];
  return `${REFERENCE_ENDPOINT}/${network}/${suffix}`;
}
