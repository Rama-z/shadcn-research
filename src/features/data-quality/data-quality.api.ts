import { axiosInstance } from "@/lib/axios";
import type {
  TDataQualityTab,
  TDataQualityResponse,
  IDataQualityParams,
  TDataQualityMap,
} from "./data-quality.types";

/**
 * Fetch data quality data.
 * GET /data-quality/api/v1/{type}
 *
 * @param type  - The quality tab (completeness | timeliness | validity)
 * @param params - Optional query parameters (page, size, search, sort, etc.)
 */
export async function getDataQuality<T extends TDataQualityTab>(
  type: T,
  params?: IDataQualityParams
) {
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
