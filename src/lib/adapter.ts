import { TTableQueryParams } from "@/shared";

export function paramsReferenceService(params: TTableQueryParams) {
  const { smartSearch, maxTimestamp, page, size, sortBy, sortDir, ...filters } = params;

  const date = params.maxTimestamp;

  return {
    keyword: smartSearch,
    date,
    page,
    size,
    sort:
      sortBy && sortDir ? [`${params.sortBy},${params.sortDir.toLocaleUpperCase()}`] : undefined,
    ...filters,
  };
}
