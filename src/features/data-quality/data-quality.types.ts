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
    totalPages: number;
    number: number;
    numberOfElements: number;
    pageable: {
      offset: number;
      pageNumber: number;
      pageSize: number;
      paged: boolean;
      sort: {
        empty: boolean;
        sorted: boolean;
        unsorted: boolean;
      };
    };
    size: number;
    sort: { empty: false; sorted: true; unsorted: false };
    totalElements: 34;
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
