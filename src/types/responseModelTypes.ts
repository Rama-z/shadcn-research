export type TCompletenessData = {
  id: number;
  timestamp: number;
  filename: string | null;
  ipAddress: string | null;
  region: string;
  vendor: string;
  category: string;
  neType: string;
  rule: string;
  count: number;
  expectedCount: number;
  result: number;
};

export type TTimelinessData = {
  id: number;
  timestamp: number;
  filename: string | null;
  ipAddress: string;
  region: string;
  vendor: string;
  category: string;
  neType: string;
  startTime: number;
  endTime: number;
  processingTime: number;
};

export type TValidityData = {
  id: number;
  timestamp: number;
  filename: string | null;
  ipAddress: string;
  region: string;
  vendor: string;
  category: string;
  neType: string;
  count: number;
  expectedCount: number;
  result: number;
};

export type TDataQualityResponse = {
  data: {
    content: TCompletenessData[] | TTimelinessData[] | TValidityData[];
  };
  meta: {
    page: number;
    size: number;
    total: number;
    totalPages: number;
  };
  status: number;
  message: string;
};
