import { axiosInstance } from "@/lib/axios";
import { TParams } from "@/shared";

import type {
  TDataQualityTab,
  TDataQualityResponse,
  TDataQualityMap,
  TRegionResponse,
} from "./data-quality.types";

/**
 * Fetch data quality data.
 * GET /data-quality/api/v1/{type}
 *
 * @param type  - The quality tab (completeness | timeliness | validity)
 * @param params - Optional query parameters (page, size, search, sort, etc.)
 */

export async function getDataQuality<T extends TDataQualityTab>(type: T, params?: TParams) {
  // Strip undefined values so they are not sent as "undefined" strings
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
    : undefined;

  const response = await axiosInstance.get<TDataQualityResponse<TDataQualityMap[T]>>(
    `/data-quality/api/v1/${type?.toLowerCase()}`,
    { params: cleanParams }
  );

  return response.data;
}

export async function getRegions() {
  const response = await axiosInstance.get<TRegionResponse>(`/data-quality/api/v1/filter/region`);

  return response.data;
}
