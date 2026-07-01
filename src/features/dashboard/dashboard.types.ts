import type { TDashboardData } from "@/types";

export type TDashboardResponse = {
  data: {
    dailySummary: {
      completeness: {
        percentage: number;
        delta: number;
      };
      timeliness: {
        percentage: number;
        delta: number;
      };
      validity: {
        percentage: number;
        delta: number;
      };
    };
    hourlyGroupedSummary: {
      labels: Array<string>;
      datasets: Array<{
        label: string;
        value: number[];
      }>;
    };
    lastUpdated: "2026-06-30T04:13:47.909019995Z";
    content: TDashboardData[];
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
