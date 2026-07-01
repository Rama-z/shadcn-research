import { TParams } from "@/shared";
import { axiosInstance } from "@/lib/axios";

import type { TDashboardResponse } from "./dashboard.types";

export async function getDashboardData(params?: TParams) {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
    : undefined;

  try {
    const response = await axiosInstance.get<TDashboardResponse>(`/data-quality/api/v1/summary`, {
      params: cleanParams,
    });
    return response.data;
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "response" in error &&
      error.response &&
      typeof error.response === "object" &&
      "data" in error.response &&
      error.response.data &&
      typeof error.response.data === "object" &&
      "message" in error.response.data &&
      typeof error.response.data.message === "string"
    ) {
      throw new Error(`Gagal memuat data dashboard: ${error.response.data.message}`);
    }
    throw new Error("Terjadi kesalahan sistem saat memuat data dashboard. Silakan coba lagi.");
  }
}
