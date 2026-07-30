import type { TDashboardData } from "@/types";

type TDashboardChartDataset = {
  label: string;
  value: number[];
};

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
      datasets: TDashboardChartDataset[];
    };
    lastUpdated: string;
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

export type TPeriodicBreachSlaResponse = {
  status: number;
  data: {
    labels: number[];
    datasets: TDashboardChartDataset[];
  };
  message: string;
};
