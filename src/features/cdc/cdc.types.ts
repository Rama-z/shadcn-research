export type TCdcItem = {
  id: string;
};

export type TCdcParams = {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
};

export type TCdcResponse = {
  data: {
    content: TCdcItem[];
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
