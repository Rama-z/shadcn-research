import * as Components from "@/components";
import { TCmZteData } from "@/types";
import * as Shared from "@/shared";
import { useMemo } from "react";
import useTable from "@/shared/hooks/use-table";
import { useCmZteFetcher, useCmZteInfiniteFilterOptions } from "../reference.hooks";

type TAsyncFilterOptions = ReturnType<typeof useCmZteInfiniteFilterOptions>;

const buildCmZteAsyncFilter = (label: string, filter: TAsyncFilterOptions) => ({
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
    if (filter.hasNextPage && !filter.isFetchingNextPage) {
      filter.fetchNextPage();
    }
  },
});

export function ConfigurationManagement() {
  const cellIdentityFilter = useCmZteInfiniteFilterOptions({
    key: "cellIdentity",
  });
  const gbtsSiteManagerFilter = useCmZteInfiniteFilterOptions({
    key: "gbtsSiteManager",
  });
  const gbssFunctionFilter = useCmZteInfiniteFilterOptions({
    key: "gbssFunction",
  });
  const ggsnCellFilter = useCmZteInfiniteFilterOptions({
    key: "ggsmCell",
  });

  const configurationManagementFilterOptions = useMemo(
    () => ({
      ...Shared.CONFIGURATION_MANAGEMENT_FILTER_OPTIONS,
      cellIdentity: buildCmZteAsyncFilter("Cell Identity", cellIdentityFilter),
      gbtsSiteManager: buildCmZteAsyncFilter("GBTS Site Manager", gbtsSiteManagerFilter),
      gbssFunction: buildCmZteAsyncFilter("GBSS Function", gbssFunctionFilter),
      ggsmCell: buildCmZteAsyncFilter("GGSN Cell", ggsnCellFilter),
    }),
    [cellIdentityFilter, gbssFunctionFilter, gbtsSiteManagerFilter, ggsnCellFilter]
  );

  const { ...tableProps } = useTable({
    filterOptions: configurationManagementFilterOptions,
    emptyFilter: Shared.EMPTY_CONFIGURATION_MANAGEMENT_FILTERS,
  });

  const {
    data: cmZteData,
    isFetching,
    refetch,
  } = useCmZteFetcher({
    params: tableProps?.queryParams,
  });

  const fullData = cmZteData?.data?.content;

  return (
    <Components.EstablishedTable<TCmZteData>
      {...tableProps}
      data={fullData as TCmZteData[]}
      isLoading={isFetching}
      onRefresh={() => void refetch()}
      isRefreshing={isFetching}
      totalPages={cmZteData?.data?.totalPages as number}
      totalData={cmZteData?.data?.totalElements as number}
      columns={Shared.ReferenceCmZteColumns}
      emptyFilter={Shared.EMPTY_CONFIGURATION_MANAGEMENT_FILTERS}
      filterOptions={configurationManagementFilterOptions}
    />
  );
}
