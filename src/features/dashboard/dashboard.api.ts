import { axiosInstance } from "@/lib/axios";

import type {
  TDashboardQueryParams,
  TDashboardResponse,
  TPeriodicBreachSlaResponse,
} from "./dashboard.types";

export async function getDashboardData() {
  try {
    const response = await axiosInstance.get<TDashboardResponse>(
      `/data-quality/api/v2/summary/daily-breach-sla`
    );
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
      throw new Error(`Gagal memuat data dashboard: ${error.response.data.message}`, {
        cause: error,
      });
    }
    throw new Error("Terjadi kesalahan sistem saat memuat data dashboard. Silakan coba lagi.", {
      cause: error,
    });
  }
}

export async function getPeriodicBreachSlaData(params?: TDashboardQueryParams) {
  const cleanParams = params
    ? Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined))
    : undefined;

  try {
    const response = await axiosInstance.get<TPeriodicBreachSlaResponse>(
      `/data-quality/api/v2/summary/periodic-breach-sla`,
      {
        params: cleanParams,
      }
    );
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
      throw new Error(`Gagal memuat data line chart: ${error.response.data.message}`, {
        cause: error,
      });
    }
    throw new Error("Terjadi kesalahan sistem saat memuat data line chart. Silakan coba lagi.", {
      cause: error,
    });
  }
}
