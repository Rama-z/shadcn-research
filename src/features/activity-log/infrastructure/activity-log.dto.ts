export interface ActivityLogEntryDto {
  id: number;
  username: string;
  activityLog: string;
  activityDate: string | null;
}

interface ActivityLogSortDto {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

export interface ActivityLogPageDto {
  content: ActivityLogEntryDto[];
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
    sort: ActivityLogSortDto;
  };
  sort: ActivityLogSortDto;
}

export interface ActivityLogResponseDto {
  data: ActivityLogPageDto;
  status: number | string;
  message: string | null;
}
