export type TTableColumn<C> = {
  key: keyof C;
  label: string;
  className?: string;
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
  [key: string]: string | number | boolean | undefined;
};
