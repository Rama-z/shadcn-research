import * as Components from "@/components";
import { TCmZteData } from "@/types";
import * as Shared from "@/shared";
import { useMemo, useState } from "react";
import useTable from "@/shared/hooks/use-table";
import {
  useCmZteFetcher,
  useDebouncedValue,
  useReference2GFilterFetcher,
  useReference2GSiteIdFilterFetcher,
} from "../reference.hooks";

export function ConfigurationManagement({
  dateRange,
}: {
  dateRange: { from: number; to: number };
}) {
  const [siteIdSearch, setSiteIdSearch] = useState("");
  const debouncedSiteIdSearch = useDebouncedValue(siteIdSearch);
  const { data: reference2GFilters } = useReference2GFilterFetcher();
  const {
    data: siteIdPages,
    fetchNextPage: fetchNextSiteIdPage,
    hasNextPage: hasNextSiteIdPage,
    isFetchingNextPage: isFetchingNextSiteIdPage,
    isLoading: isLoadingSiteId,
  } = useReference2GSiteIdFilterFetcher({
    search: debouncedSiteIdSearch,
  });
  const siteIdOptions = useMemo(
    () => Array.from(new Set(siteIdPages?.pages.flatMap((page) => page.data.content) ?? [])),
    [siteIdPages]
  );

  const reference2GFilterOptions = useMemo(
    () => ({
      ...Shared.DATA_REFERENCE_2G_FILTER_OPTIONS,
      siteId: {
        label: "Site ID",
        options: siteIdOptions,
        optionsValue: siteIdOptions,
        variant: "dropdown" as const,
        multiple: true,
        showBadge: true,
        searchValue: siteIdSearch,
        searchPlaceholder: "Search Site ID",
        isLoading: isLoadingSiteId,
        isFetchingMore: isFetchingNextSiteIdPage,
        hasMore: hasNextSiteIdPage,
        onSearch: setSiteIdSearch,
        onLoadMore: () => {
          if (hasNextSiteIdPage && !isFetchingNextSiteIdPage) {
            fetchNextSiteIdPage();
          }
        },
      },
      lac: {
        label: "LAC",
        options: reference2GFilters?.lac ?? [],
        optionsValue: reference2GFilters?.lac ?? [],
        variant: "dropdown" as const,
        multiple: true,
        showBadge: true,
      },
      ci: {
        label: "CI",
        options: reference2GFilters?.ci ?? [],
        optionsValue: reference2GFilters?.ci ?? [],
        variant: "dropdown" as const,
        multiple: true,
        showBadge: true,
      },
      neid: {
        label: "NE ID",
        options: reference2GFilters?.neid ?? [],
        optionsValue: reference2GFilters?.neid ?? [],
        variant: "dropdown" as const,
        multiple: true,
        showBadge: true,
      },
    }),
    [
      fetchNextSiteIdPage,
      hasNextSiteIdPage,
      isFetchingNextSiteIdPage,
      isLoadingSiteId,
      reference2GFilters,
      siteIdOptions,
      siteIdSearch,
    ]
  );

  const { ...tableProps } = useTable({
    filterOptions: reference2GFilterOptions,
    emptyFilter: Shared.EMPTY_DATA_REFERENCE_2G_FILTERS,
    dateRange,
  });

  const { data: cmZteData } = useCmZteFetcher({
    params: tableProps?.queryParams,
  });

  const fullData = cmZteData?.data?.content;

  return (
    <Components.EstablishedTable<TCmZteData>
      {...tableProps}
      data={fullData as TCmZteData[]}
      totalPages={cmZteData?.data?.totalPages as number}
      totalData={cmZteData?.data?.totalElements as number}
      columns={Shared.ReferenceCmZteColumns}
      emptyFilter={Shared.EMPTY_DATA_REFERENCE_2G_FILTERS}
      filterOptions={reference2GFilterOptions}
    />
  );
}
