// src/features/reference/reference.api.ts
import { axiosInstance } from "@/lib/axios";
import { TParams, TTableQueryParams } from "@/shared";

import type { TNetworkTab, TICamMap, TICamResponse, TCmZteResponse } from "./reference.types";
import { paramsReferenceService } from "@/lib/adapter";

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
