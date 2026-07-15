// src/features/reference/reference.api.ts
import { axiosInstance } from "@/lib/axios";
import { TTableQueryParams } from "@/shared";

import type {
  TCmZteFilterKey,
  TCmZteFilterSuffix,
  TNetworkTab,
  TReference2GBulkFilterKey,
  TReference2GFilterKey,
  TReferenceFilterKey,
  TReferenceFilterData,
  TReferenceFilterParams,
  TReferenceFilterPageResponse,
  TReferenceFilterResponse,
  TReferenceFilterSuffix,
  TReferenceNetwork,
  TICamMap,
  TICamResponse,
  TCmZteResponse,
} from "./reference.types";
import { paramsReferenceService } from "@/lib/adapter";

const referenceFilterSuffixes = {
  "2g": {
    siteId: "site-id",
    neid: "ne-id",
    lac: "lac",
    ci: "ci",
  },
  "4g": {
    enodebId: "enodeb-id",
    neid: "ne-id",
    ci: "ci",
  },
  "5g": {
    gnodebId: "gnodeb-id",
    neid: "ne-id",
    ci: "ci",
  },
} as const;

const reference2GBulkFilterKeys: TReference2GBulkFilterKey[] = ["neid", "lac", "ci"];

const cmZteFilterSuffixes = {
  cellIdentity: "cell-identity",
  gbtsSiteManager: "gbts-site-manager",
  gbssFunction: "gbss-function",
  ggsmCell: "ggsn-cell",
} as const satisfies Record<TCmZteFilterKey, TCmZteFilterSuffix>;

function getReferenceFilterEndpoint<T extends TReferenceNetwork>(
  network: T,
  key: TReferenceFilterKey<T>
) {
  const suffix = (
    referenceFilterSuffixes[network] as unknown as Record<string, TReferenceFilterSuffix<T>>
  )[key];

  return `/reference/api/v1/${network}/${suffix}`;
}

function getReferenceFilterKeys<T extends TReferenceNetwork>(network: T) {
  return Object.keys(referenceFilterSuffixes[network]) as TReferenceFilterKey<T>[];
}

export const referenceFilterConfig = {
  suffixes: referenceFilterSuffixes,
  getEndpoint: getReferenceFilterEndpoint,
};

function getCmZteFilterEndpoint(key: TCmZteFilterKey) {
  return `/reference/api/v1/cm-zte/${cmZteFilterSuffixes[key]}`;
}

/**
 * Fetch 2G, 4G, 5G data.
 * GET /reference/api/v1/{type}
 *
 * @param type  - The 2G tab (2gSite | 2gImt | 4gSite | 4gImt | 5gSite | 5gImt)
 * @param params - Optional query parameters (page, size, search, sort, etc.)
 */

export async function getICamData<T extends TNetworkTab>(type: T, params?: TTableQueryParams) {
  const referenceParams = params ? paramsReferenceService(params) : undefined;
  const cleanParams = referenceParams
    ? Object.fromEntries(
        Object.entries(referenceParams).filter(([, v]) => v !== undefined && v !== "")
      )
    : undefined;

  const response = await axiosInstance.get<TICamResponse<TICamMap[T]>>(
    `/reference/api/v1/${type?.toLowerCase()}/search`,
    { params: cleanParams }
  );

  return response.data;
}

export async function getCmZteData(params: TTableQueryParams) {
  // 1. Lakukan adaptasi / mapping data terlebih dahulu menggunakan params yang tipe datanya masih TTableQueryParams
  const referenceParams = paramsReferenceService(params);

  // 2. Bersihkan nilai undefined atau string kosong dari object hasil adaptasi
  const cleanParams = Object.fromEntries(
    Object.entries(referenceParams).filter(([, v]) => v !== undefined && v !== "")
  );

  const response = await axiosInstance.get<TCmZteResponse>(`/reference/api/v1/cm-zte/search`, {
    params: cleanParams,
  });

  return response.data;
}

export async function getCmZteFilterPage({
  key,
  page = 0,
  search = "",
  size = 20,
}: {
  key: TCmZteFilterKey;
  page?: number;
  search?: string;
  size?: number;
}) {
  const response = await axiosInstance.get<TReferenceFilterPageResponse>(
    getCmZteFilterEndpoint(key),
    {
      params: {
        keyword: search,
        page,
        size,
      },
    }
  );

  return response.data;
}

export async function getReferenceFilter<T extends TReferenceNetwork>({
  key,
  network,
  params,
}: {
  key: TReferenceFilterKey<T>;
  network: T;
  params?: TReferenceFilterParams;
}) {
  const endpoint = getReferenceFilterEndpoint(network, key);
  const response = await axiosInstance.get<TReferenceFilterResponse>(endpoint, {
    params: {
      keyword: params?.keyword ?? "",
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    },
  });

  return response.data;
}

export async function getReferenceFilters<T extends TReferenceNetwork>({
  exclude = [],
  network,
  params,
}: {
  exclude?: TReferenceFilterKey<T>[];
  network: T;
  params?: TReferenceFilterParams;
}) {
  const filterEntries = await Promise.all(
    getReferenceFilterKeys(network)
      .filter((key) => !exclude.includes(key))
      .map(async (key) => {
        const response = await getReferenceFilter({ key, network, params });

        return [key, response.data] as const;
      })
  );

  return Object.fromEntries(filterEntries) as Partial<
    Record<TReferenceFilterKey<T>, TReferenceFilterData>
  >;
}

export async function getReferenceFilterPage<T extends TReferenceNetwork>({
  key,
  network,
  page = 0,
  search = "",
  size = 20,
}: {
  key: TReferenceFilterKey<T>;
  network: T;
  page?: number;
  search?: string;
  size?: number;
}) {
  const response = await axiosInstance.get<TReferenceFilterPageResponse>(
    getReferenceFilterEndpoint(network, key),
    {
      params: {
        keyword: search,
        page,
        size,
      },
    }
  );

  return response.data;
}

export async function getReference2GFilter(key: TReference2GFilterKey) {
  return getReferenceFilter({ key, network: "2g" });
}

export async function getReference2GFilters(params?: TReferenceFilterParams) {
  const filterEntries = await Promise.all(
    reference2GBulkFilterKeys.map(async (key) => {
      const response = await getReferenceFilter({ key, network: "2g", params });

      return [key, response.data] as const;
    })
  );

  return Object.fromEntries(filterEntries) as Record<
    TReference2GBulkFilterKey,
    TReferenceFilterData
  >;
}

export async function getReference2GSiteIdFilter({
  page = 0,
  search = "",
  size = 20,
}: {
  page?: number;
  search?: string;
  size?: number;
}) {
  return getReferenceFilterPage({
    key: "siteId",
    network: "2g",
    page,
    search,
    size,
  });
}
