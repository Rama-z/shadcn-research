import { axiosInstance } from "@/lib/axios";

import type { TCdcParams, TCdcResponse } from "./cdc.types";

export async function getCdc(params?: TCdcParams) {
  const response = await axiosInstance.get<TCdcResponse>("/cdc", {
    params,
  });

  return response.data;
}
