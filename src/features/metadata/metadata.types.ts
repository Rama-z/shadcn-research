/** A metadata reference returned by the metadata search endpoint. */
export type TMetadataReference = {
  id: number;
  technology: string;
  type: string;
  vendor: string;
  outputField: string;
  sourceType: string;
  sourceField: string;
  neName: string | null;
  remarks: string | null;
  [key: string]: unknown;
};

export type TMetadataPage = {
  content: TMetadataReference[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
};

export type TMetadataMeta = {
  timestamp: string;
  requestId: string;
};

export type TMetadataResponse = {
  data: TMetadataPage;
  meta: TMetadataMeta;
};
