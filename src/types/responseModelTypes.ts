export type TCompletenessData = {
  id: number;
  timestamp: number;
  filename: string | null;
  ipSource: string | null;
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
  ipSource: string;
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
  ipSource: string;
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

export type T2GData = {
  id: number;
  date: string;
  vendor: string;
  cellName: string;
  siteId: string;
  siteName: string;
  bscName: string;
  lac: string;
  ci: string;
  neId: string;
  cellNameAlias: string;
  updatedAt: string;
  meid: string;
};

export type T4GData = {
  id: number;
  date: string;
  vendor: string;
  cellName: string;
  siteId: string;
  siteName: string;
  enodebId: string;
  enodebName: string;
  tac: string;
  ci: string;
  neId: string;
  cellNameAlias: string;
  updatedAt: string;
};

export type T5GData = {
  id: number;
  date: string;
  vendor: string;
  cellName: string;
  siteId: string;
  siteName: string;
  gnodebId: string;
  gnodebName: string;
  tac: string;
  ci: string;
  neId: string;
  cellNameAlias: string;
  updatedAt: string;
};

export type TCmZteData = {
  id: number;
  cellIdentity: string;
  userLabel: string;
  updatedAt: string;
  gbtsSiteManager: string;
  gbssFunction: string;
  ggsmCell: string;
};

export type TDashboardData = Record<string, unknown>;
