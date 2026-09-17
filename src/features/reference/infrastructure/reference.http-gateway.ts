import axios from "axios";

import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceFilterQuery,
  ReferenceGateway,
  ReferenceListQuery,
} from "../application/reference.gateway";
import { ReferenceFailure } from "../application/reference.failure";
import type { ReferenceNetwork } from "../domain/reference-record";
import { toCmZtePage, toReferenceFilterPage, toReferenceNetworkPage } from "./reference.mapper";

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

export function createReferenceHttpGateway(httpClient: ReferenceHttpClient): ReferenceGateway {
  return {
    async listNetwork(network, query) {
      try {
        const response = await httpClient.get(`${REFERENCE_ENDPOINT}/${network}/search`, {
          params: toReferenceApiParams(query),
        });
        return toReferenceNetworkPage(network, response.data);
      } catch (error) {
        throw toReferenceFailure(error);
      }
    },

    async listCmZte(query) {
      try {
        const response = await httpClient.get(`${REFERENCE_ENDPOINT}/cm-zte/search`, {
          params: toReferenceApiParams(query),
        });
        return toCmZtePage(response.data);
      } catch (error) {
        throw toReferenceFailure(error);
      }
    },

    async listNetworkFilter(network, key, query) {
      try {
        const response = await httpClient.get(getNetworkFilterEndpoint(network, key), {
          params: toFilterApiParams(query),
        });
        return toReferenceFilterPage(response.data);
      } catch (error) {
        throw toReferenceFailure(error);
      }
    },

    async listCmZteFilter(key, query) {
      try {
        const response = await httpClient.get(
          `${REFERENCE_ENDPOINT}/cm-zte/${cmZteFilterSuffixes[key]}`,
          { params: toFilterApiParams(query) }
        );
        return toReferenceFilterPage(response.data);
      } catch (error) {
        throw toReferenceFailure(error);
      }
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

function toReferenceFailure(error: unknown): ReferenceFailure {
  if (error instanceof ReferenceFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new ReferenceFailure("forbidden", "Reference request was forbidden.", { cause: error });
  }

  return new ReferenceFailure("transient", "Reference request failed.", { cause: error });
}
