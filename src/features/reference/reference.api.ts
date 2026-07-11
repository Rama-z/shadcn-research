// src/features/reference/reference.api.ts
import { axiosInstance } from "@/lib/axios";
import { TParams, TTableQueryParams } from "@/shared";

import type {
  TNetworkTab,
  TReference2GBulkFilterKey,
  TReference2GFilterKey,
  TReferenceFilterPageResponse,
  TReferenceFilterResponse,
  TICamMap,
  TICamResponse,
  TCmZteResponse,
} from "./reference.types";
import { paramsReferenceService } from "@/lib/adapter";

const reference2GBulkFilterEndpoints: Record<TReference2GBulkFilterKey, string> = {
  lac: "/reference/api/v1/2g/lac",
  ci: "/reference/api/v1/2g/ci",
  neid: "/reference/api/v1/2g/ne-id",
};

const reference2GSiteIdEndpoint = "/reference/api/v1/2g/site-id";

/**
 * Fetch 2G, 4G, 5G data.
 * GET /reference/api/v1/{type}
 *
 * @param type  - The 2G tab (2gSite | 2gImt | 4gSite | 4gImt | 5gSite | 5gImt)
 * @param params - Optional query parameters (page, size, search, sort, etc.)
 */

export async function getICamData<T extends TNetworkTab>(type: T, params?: TParams) {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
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

export async function getReference2GFilter(key: TReference2GFilterKey) {
  const endpoint =
    key === "siteId" ? reference2GSiteIdEndpoint : reference2GBulkFilterEndpoints[key];
  const response = await axiosInstance.get<TReferenceFilterResponse>(endpoint);

  return response.data;
}

export async function getReference2GFilters() {
  const filterEntries = await Promise.all(
    (Object.keys(reference2GBulkFilterEndpoints) as TReference2GBulkFilterKey[]).map(async (key) => {
      const response = await getReference2GFilter(key);

      return [key, response.data] as const;
    })
  );

  return Object.fromEntries(filterEntries) as Record<TReference2GBulkFilterKey, string[]>;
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
  const response = await axiosInstance.get<TReferenceFilterPageResponse>(reference2GSiteIdEndpoint, {
    params: {
      page,
      search,
      size,
    },
  });

  return response.data;
}
