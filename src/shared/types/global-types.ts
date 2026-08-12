import type { ReactNode } from "react";

export type TTableColumn<C> = {
  key: keyof C;
  label: string;
  className?: string;
  render?: (row: C) => ReactNode;
  cellVariant?:
    "completionBar" | "connectorLink" | "connectorStatus" | "connectorAction" | "truncatedText";
  format?: "date" | "date-utc" | "duration";
  /** Set to `false` to disable sorting on this column. Defaults to `true`. */
  sortable?: boolean;
};

export type TParams = {
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
  order?: "asc" | "desc";
  startDate?: string;
  endDate?: string;
  /** Catch-all for any additional query params */
  [key: string]: string | number | boolean | undefined | unknown[];
};

export type TTableQueryParams = {
  page: number;
  size: number;
  sortBy: string;
  sortDir: "asc" | "desc" | string;
  minTimestamp?: number;
  maxTimestamp?: number;
  smartSearch: string;
};
