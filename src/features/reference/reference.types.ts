// src/features/reference/reference.types.ts

import { IDataTable } from "@/components/organisms/established-table/types";

/**
 * Response shape returned by the /api/v1/2g/count endpoint.
 * Adjust these fields to match your actual API response.
 */
export type TwoGCountResponse = {
  data: {
    content: IDataTable[];
  };
  status: string;
  message: string;
};

export type TNetworkTab = "2G" | "4G" | "5G";
