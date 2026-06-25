// src/features/reference/reference.types.ts
import { T2GData, T4GData, T5GData, TCmZteData } from "@/types";

/**
 * Response shape returned by the /api/v1/2g/count endpoint.
 * Adjust these fields to match your actual API response.
 */

export type TCmZteResponse = {
  data: {
    content: TCmZteData[];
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

export type TICamResponse<T> = {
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

export type TICamMap = {
  "2G": T2GData;
  "4G": T4GData;
  "5G": T5GData;
};

export type TNetworkTab = "2G" | "4G" | "5G";

export type TReference2G = {
  data: T2GData[];
};

export type TReference4G = {
  data: T4GData[];
};

export type TReference5G = {
  data: T5GData[];
};
