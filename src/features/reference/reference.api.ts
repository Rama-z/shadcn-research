// src/features/reference/reference.api.ts
import { axiosInstance } from "@/lib/axios";
import { TParams } from "@/shared";

import type { TNetworkTab, TICamMap, TICamResponse, TCmZteResponse } from "./reference.types";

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

export async function getCmZteData(params?: TParams) {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
    : undefined;

  const response = await axiosInstance.get<TCmZteResponse>(`/reference/api/v1/cm-zte/search`, {
    params: cleanParams,
  });

  return response.data;
}
