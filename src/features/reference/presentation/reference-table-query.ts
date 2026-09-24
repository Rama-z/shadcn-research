import type { ReferenceListQuery } from "../domain/repositories/reference.repository";
import type { TTableQueryParams } from "@/shared";

export function toReferenceListQuery(params: TTableQueryParams): ReferenceListQuery {
  const { page, size, smartSearch, sortBy, sortDir, minTimestamp, maxTimestamp, ...filters } =
    params as TTableQueryParams & Record<string, unknown>;

  return {
    pageIndex: page,
    pageSize: size,
    search: smartSearch,
    ...(sortBy && sortDir
      ? { sort: { field: sortBy, direction: sortDir.toLowerCase() as "asc" | "desc" } }
      : {}),
    ...(minTimestamp !== undefined ? { fromTimestamp: minTimestamp } : {}),
    ...(maxTimestamp !== undefined ? { toTimestamp: maxTimestamp } : {}),
    filters: Object.fromEntries(
      Object.entries(filters).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""
      )
    ),
  };
}
