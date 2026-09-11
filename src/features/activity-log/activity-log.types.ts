// ─── Activity Log Types ─────────────────────────────

export type TActivityLogEntry = {
  id: number;
  username: string;
  activityLog: string;
  activityDate: string; // ISO 8601 string, e.g. "2026-09-10T08:44:59.308Z"
};

export type TActivityLogResponse = {
  data: {
    content: TActivityLogEntry[];
    totalPages: number;
    totalElements: number;
    number: number;
    numberOfElements: number;
    size: number;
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
    sort: {
      empty: boolean;
      sorted: boolean;
      unsorted: boolean;
    };
  };
  status: number | string;
  message: string | null;
};
