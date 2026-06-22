// src/features/reference/reference.api.ts
import { axiosInstance } from "@/lib/axios";
import type { TNetworkTab, TwoGCountResponse } from "./reference.types";

/**
 * Fetch the 2G network count data.
 * GET /api/v1/2g/count
 */
export async function getICamData(type: TNetworkTab) {
  const response = await axiosInstance.get<TwoGCountResponse>(
    `/reference/api/v1/${type?.toLowerCase()}/search`
  );

  return response.data;
}
