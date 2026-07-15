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

export type TReferenceNetwork = Lowercase<TNetworkTab>;

export type TReferenceFilterKeyByNetwork = {
  "2g": "siteId" | "neid" | "lac" | "ci";
  "4g": "enodebId" | "neid" | "ci";
  "5g": "gnodebId" | "neid" | "ci";
};

export type TReferenceFilterKey<T extends TReferenceNetwork = TReferenceNetwork> =
  TReferenceFilterKeyByNetwork[T];

export type TReferenceFilterSuffixByNetwork = {
  "2g": "site-id" | "ne-id" | "lac" | "ci";
  "4g": "enodeb-id" | "ne-id" | "ci";
  "5g": "gnodeb-id" | "ne-id" | "ci";
};

export type TReferenceFilterSuffix<T extends TReferenceNetwork = TReferenceNetwork> =
  TReferenceFilterSuffixByNetwork[T];

export type TReference2GFilterKey = TReferenceFilterKey<"2g">;

export type TReference2GBulkFilterKey = TReference2GFilterKey;

export type TCmZteFilterKey = "cellIdentity" | "gbtsSiteManager" | "gbssFunction" | "ggsmCell";

export type TCmZteFilterSuffix =
  | "cell-identity"
  | "gbts-site-manager"
  | "gbss-function"
  | "ggsn-cell";

export type TReferenceFilterData = {
  content: string[];
  last: boolean;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type TReferenceFilterParams = {
  keyword?: string;
  page?: number;
  size?: number;
};

export type TReferenceFilterResponse = {
  data: TReferenceFilterData;
  status: string;
  message: string;
};

export type TReferenceFilterPageResponse = TReferenceFilterResponse;
