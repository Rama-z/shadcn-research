// src/features/reference/reference.types.ts

// import { IDataTable } from "@/components/organisms/established-table/types";
import { TTimelinessData, TValidityData, TCompletenessData } from "@/types";

/**
 * Response shape returned by the /api/v1/2g/count endpoint.
 * Adjust these fields to match your actual API response.
 */
export type TDataQualityResponse<T> = {
  data: {
    content: T[];
  };
  status: string;
  message: string;
};

export type TDataQualityMap = {
  completeness: TCompletenessData;
  timeliness: TTimelinessData;
  validity: TValidityData;
};

export type TDataQualityTab = "validity" | "timeliness" | "completeness";

export type TDataQualityTimeliness = {
  data: TTimelinessData[];
};

export type TDataQualityCompleteness = {
  data: TCompletenessData[];
};

export type TDataQualityValidity = {
  data: TValidityData[];
};

/**
 * Query parameters that can be passed to the data quality API.
 * All fields are optional — only provided fields will be sent.
 */
export interface IDataQualityParams {
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
  order?: "asc" | "desc";
  startDate?: string;
  endDate?: string;
  /** Catch-all for any additional query params */
  [key: string]: string | number | boolean | undefined;
}
