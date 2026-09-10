import { paramsReferenceService } from "@/lib/adapter";
import { axiosInstance } from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constant/apiEndpoints";
import type { TTableQueryParams } from "@/shared";

import type { TMetadataResponse } from "./metadata.types";

const cleanParams = (params?: Record<string, unknown>) =>
  params
    ? Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
      )
    : undefined;

/**
 * Fetch metadata references.
 * GET /reference/api/v1/metadata-reference/search
 *
 * Query parameters use the same adapter as the Reference feature so table
 * state is sent to the backend as keyword/page/size/sort.
 */
export async function getMetadataData(params?: TTableQueryParams) {
  const metadataParams = params ? paramsReferenceService(params) : undefined;

  const response = await axiosInstance.get<TMetadataResponse>(API_ENDPOINTS.METADATA.GET_LIST, {
    params: cleanParams(metadataParams),
  });

  return response.data;
}
