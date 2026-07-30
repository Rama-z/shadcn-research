import { useMemo, useState } from "react";

import * as Shared from "@/shared";
import * as Components from "@/components";
import { T4GData, T5GData, T2GData } from "@/types";

import { useICamFetcher, useReferenceInfiniteFilterOptions } from "../reference.hooks";
import { TNetworkTab } from "../reference.types";

type TAsyncFilterOptions = {
  options: string[];
  search: string;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  setSearch: (value: string) => void;
  fetchNextPage: () => unknown;
};

const buildReferenceAsyncFilter = (label: string, filter: TAsyncFilterOptions) => ({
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

export function IntegratedCam() {
  const [activeTab, setActiveTab] = useState<TNetworkTab>("2G");
  const siteIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "2G",
    key: "siteId",
    network: "2g",
  });
  const lacFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "2G",
    key: "lac",
    network: "2g",
  });
  const ciFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "2G",
    key: "ci",
    network: "2g",
  });
  const neIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "2G",
    key: "neid",
    network: "2g",
  });
  const enodebIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "4G",
    key: "enodebId",
    network: "4g",
  });
  const fourGCiFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "4G",
    key: "ci",
    network: "4g",
  });
  const fourGNeIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "4G",
    key: "neid",
    network: "4g",
  });
  const gnodebIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "5G",
    key: "gnodebId",
    network: "5g",
  });
  const fiveGCiFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "5G",
    key: "ci",
    network: "5g",
  });
  const fiveGNeIdFilter = useReferenceInfiniteFilterOptions({
    enabled: activeTab === "5G",
    key: "neid",
    network: "5g",
  });

  const reference2GFilterOptions = useMemo(
    () => ({
      ...Shared.DATA_REFERENCE_2G_FILTER_OPTIONS,
      siteId: buildReferenceAsyncFilter("Site ID", siteIdFilter),
      lac: buildReferenceAsyncFilter("LAC", lacFilter),
      ci: buildReferenceAsyncFilter("CI", ciFilter),
      neid: buildReferenceAsyncFilter("NE ID", neIdFilter),
    }),
    [ciFilter, lacFilter, neIdFilter, siteIdFilter]
  );
  const reference4GFilterOptions = useMemo(
    () => ({
      ...Shared.DATA_REFERENCE_4G_FILTER_OPTIONS,
      enodebId: buildReferenceAsyncFilter("ENodeB ID", enodebIdFilter),
      ci: buildReferenceAsyncFilter("CI", fourGCiFilter),
      neid: buildReferenceAsyncFilter("NE ID", fourGNeIdFilter),
    }),
    [enodebIdFilter, fourGCiFilter, fourGNeIdFilter]
  );
  const reference5GFilterOptions = useMemo(
    () => ({
      ...Shared.DATA_REFERENCE_5G_FILTER_OPTIONS,
      gnodebId: buildReferenceAsyncFilter("GNodeB ID", gnodebIdFilter),
      ci: buildReferenceAsyncFilter("CI", fiveGCiFilter),
      neid: buildReferenceAsyncFilter("NE ID", fiveGNeIdFilter),
    }),
    [fiveGCiFilter, fiveGNeIdFilter, gnodebIdFilter]
  );

  const filterOptions = useMemo(() => {
    switch (activeTab) {
      case "2G":
        return reference2GFilterOptions;
      case "4G":
        return reference4GFilterOptions;
      case "5G":
        return reference5GFilterOptions;
    }
  }, [activeTab, reference2GFilterOptions, reference4GFilterOptions, reference5GFilterOptions]);

  const emptyFilter = useMemo(() => {
    switch (activeTab) {
      case "2G":
        return Shared.EMPTY_DATA_REFERENCE_2G_FILTERS;
      case "4G":
        return Shared.EMPTY_DATA_REFERENCE_4G_FILTERS;
      case "5G":
        return Shared.EMPTY_DATA_REFERENCE_5G_FILTERS;
    }
  }, [activeTab]);

  const { ...tableProps } = Shared.useTable({
    filterOptions,
    emptyFilter,
    // dateRange
  });

  const {
    data: iCamData,
    isFetching,
    refetch,
  } = useICamFetcher({
    type: activeTab,
    params: tableProps?.queryParams,
  });

  const fullData = iCamData?.data?.content;

  const handleTabChange = (tab: TNetworkTab) => {
    if (tab === activeTab) return;

    tableProps.resetTableState();
    setActiveTab(tab);
  };

  const tabLine = (
    <Components.Tabs defaultValue={activeTab} className="px-6">
      <Components.TabsList variant="line">
        <Components.TabsTrigger value="2G" onClick={() => handleTabChange("2G")}>
          2G Network
        </Components.TabsTrigger>
        <Components.TabsTrigger value="4G" onClick={() => handleTabChange("4G")}>
          4G Network
        </Components.TabsTrigger>
        <Components.TabsTrigger value="5G" onClick={() => handleTabChange("5G")}>
          5G Network
        </Components.TabsTrigger>
      </Components.TabsList>
    </Components.Tabs>
  );

  switch (activeTab) {
    case "2G":
      return (
        <>
          {tabLine}
          <Components.EstablishedTable<T2GData>
            {...tableProps}
            data={fullData as T2GData[]}
            isLoading={isFetching}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching}
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference2GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_2G_FILTERS}
            filterOptions={reference2GFilterOptions}
          />
        </>
      );
    case "4G":
      return (
        <>
          {tabLine}
          <Components.EstablishedTable<T4GData>
            {...tableProps}
            data={fullData as T4GData[]}
            isLoading={isFetching}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching}
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference4GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_4G_FILTERS}
            filterOptions={reference4GFilterOptions}
          />
        </>
      );
    case "5G":
      return (
        <>
          {tabLine}
          <Components.EstablishedTable<T5GData>
            {...tableProps}
            data={fullData as T5GData[]}
            isLoading={isFetching}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching}
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference5GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_5G_FILTERS}
            filterOptions={reference5GFilterOptions}
          />
        </>
      );
  }
}
