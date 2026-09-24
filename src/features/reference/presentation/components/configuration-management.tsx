import { useMemo } from "react";

import * as Components from "@/components";
import useTable from "@/shared/hooks/use-table";

import { useCmZteInfiniteFilterOptions, useCmZteList } from "../../composition";
import type { CmZteRecord } from "../../domain/entities/reference-record";
import { cmZteColumns, cmZteFilterOptions, emptyCmZteFilters } from "../reference.constants";
import { toReferenceListQuery } from "../reference-table-query";

type AsyncFilterOptions = ReturnType<typeof useCmZteInfiniteFilterOptions>;

const buildAsyncFilter = (label: string, filter: AsyncFilterOptions) => ({
  label,
  options: filter.options,
  optionsValue: filter.options,
  variant: "dropdown" as const,
  multiple: true,
  showBadge: true,
  searchValue: filter.search,
  searchPlaceholder: `Search ${label}`,
  isLoading: filter.isLoading,
  isFetchingMore: filter.isFetchingNextPage,
  hasMore: filter.hasNextPage,
  onSearch: filter.setSearch,
  onLoadMore: () => {
    if (filter.hasNextPage && !filter.isFetchingNextPage) void filter.fetchNextPage();
  },
});

export function ConfigurationManagement() {
  const cellIdentity = useCmZteInfiniteFilterOptions({ key: "cellIdentity" });
  const gbtsSiteManager = useCmZteInfiniteFilterOptions({ key: "gbtsSiteManager" });
  const gbssFunction = useCmZteInfiniteFilterOptions({ key: "gbssFunction" });
  const ggsmCell = useCmZteInfiniteFilterOptions({ key: "ggsmCell" });
  const filterOptions = useMemo(
    () => ({
      ...cmZteFilterOptions,
      cellIdentity: buildAsyncFilter("Cell Identity", cellIdentity),
      gbtsSiteManager: buildAsyncFilter("GBTS Site Manager", gbtsSiteManager),
      gbssFunction: buildAsyncFilter("GBSS Function", gbssFunction),
      ggsmCell: buildAsyncFilter("GGSN Cell", ggsmCell),
    }),
    [cellIdentity, gbssFunction, gbtsSiteManager, ggsmCell]
  );
  const tableProps = useTable({ filterOptions, emptyFilter: emptyCmZteFilters });
  const { data, error, isFetching, refetch } = useCmZteList({
    query: toReferenceListQuery(tableProps.queryParams),
  });

  return (
    <>
      {error ? (
        <div role="alert" className="border-destructive/40 mx-6 my-4 rounded-md border p-3 text-sm">
          Configuration Management data could not be loaded.{" "}
          <button className="underline" onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      ) : null}
      <Components.EstablishedTable<CmZteRecord>
        {...tableProps}
        data={[...(data?.entries ?? [])]}
        isLoading={isFetching}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        totalPages={data?.totalPages ?? 0}
        totalData={data?.totalEntries ?? 0}
        columns={cmZteColumns}
        emptyFilter={emptyCmZteFilters}
        filterOptions={filterOptions}
      />
    </>
  );
}
