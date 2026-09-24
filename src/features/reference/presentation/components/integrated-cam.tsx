import { useMemo, useState } from "react";

import * as Components from "@/components";
import * as Shared from "@/shared";

import { useReferenceInfiniteFilterOptions, useReferenceNetworkList } from "../../composition";
import type {
  Reference2GRecord,
  Reference4GRecord,
  Reference5GRecord,
  ReferenceNetwork,
} from "../../domain/entities/reference-record";
import {
  emptyReference2GFilters,
  emptyReference4GFilters,
  emptyReference5GFilters,
  reference2GColumns,
  reference2GFilterOptions,
  reference4GColumns,
  reference4GFilterOptions,
  reference5GColumns,
  reference5GFilterOptions,
} from "../reference.constants";
import { toReferenceListQuery } from "../reference-table-query";

type NetworkTab = "2G" | "4G" | "5G";

type AsyncFilterOptions = {
  options: string[];
  search: string;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  setSearch: (value: string) => void;
  fetchNextPage: () => unknown;
};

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

const networkByTab: Record<NetworkTab, ReferenceNetwork> = {
  "2G": "2g",
  "4G": "4g",
  "5G": "5g",
};

export function IntegratedCam() {
  const [activeTab, setActiveTab] = useState<NetworkTab>("2G");
  const activeNetwork = networkByTab[activeTab];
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

  const twoGFilters = useMemo(
    () => ({
      ...reference2GFilterOptions,
      siteId: buildAsyncFilter("Site ID", siteIdFilter),
      lac: buildAsyncFilter("LAC", lacFilter),
      ci: buildAsyncFilter("CI", ciFilter),
      neid: buildAsyncFilter("NE ID", neIdFilter),
    }),
    [ciFilter, lacFilter, neIdFilter, siteIdFilter]
  );
  const fourGFilters = useMemo(
    () => ({
      ...reference4GFilterOptions,
      enodebId: buildAsyncFilter("ENodeB ID", enodebIdFilter),
      ci: buildAsyncFilter("CI", fourGCiFilter),
      neid: buildAsyncFilter("NE ID", fourGNeIdFilter),
    }),
    [enodebIdFilter, fourGCiFilter, fourGNeIdFilter]
  );
  const fiveGFilters = useMemo(
    () => ({
      ...reference5GFilterOptions,
      gnodebId: buildAsyncFilter("GNodeB ID", gnodebIdFilter),
      ci: buildAsyncFilter("CI", fiveGCiFilter),
      neid: buildAsyncFilter("NE ID", fiveGNeIdFilter),
    }),
    [fiveGCiFilter, fiveGNeIdFilter, gnodebIdFilter]
  );

  const filterOptions =
    activeTab === "2G" ? twoGFilters : activeTab === "4G" ? fourGFilters : fiveGFilters;
  const emptyFilter =
    activeTab === "2G"
      ? emptyReference2GFilters
      : activeTab === "4G"
        ? emptyReference4GFilters
        : emptyReference5GFilters;
  const tableProps = Shared.useTable({ filterOptions, emptyFilter });
  const query = toReferenceListQuery(tableProps.queryParams);
  const { data, error, isFetching, refetch } = useReferenceNetworkList({
    network: activeNetwork,
    query,
  });

  const handleTabChange = (tab: NetworkTab) => {
    if (tab === activeTab) return;
    tableProps.resetTableState();
    setActiveTab(tab);
  };

  const tabLine = (
    <Components.Tabs value={activeTab} className="px-6">
      <Components.TabsList variant="line">
        {(["2G", "4G", "5G"] as const).map((tab) => (
          <Components.TabsTrigger key={tab} value={tab} onClick={() => handleTabChange(tab)}>
            {tab} Network
          </Components.TabsTrigger>
        ))}
      </Components.TabsList>
    </Components.Tabs>
  );

  const errorMessage = error ? (
    <div role="alert" className="border-destructive/40 mx-6 my-4 rounded-md border p-3 text-sm">
      Reference data could not be loaded.{" "}
      <button className="underline" onClick={() => void refetch()}>
        Try again
      </button>
    </div>
  ) : null;

  if (activeTab === "2G") {
    const entries: readonly Reference2GRecord[] = data?.network === "2g" ? data.entries : [];
    return (
      <>
        {tabLine}
        {errorMessage}
        <Components.EstablishedTable<Reference2GRecord>
          {...tableProps}
          data={[...entries]}
          isLoading={isFetching}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching}
          totalData={data?.totalEntries ?? 0}
          totalPages={data?.totalPages ?? 0}
          columns={reference2GColumns}
          emptyFilter={emptyReference2GFilters}
          filterOptions={twoGFilters}
        />
      </>
    );
  }
  if (activeTab === "4G") {
    const entries: readonly Reference4GRecord[] = data?.network === "4g" ? data.entries : [];
    return (
      <>
        {tabLine}
        {errorMessage}
        <Components.EstablishedTable<Reference4GRecord>
          {...tableProps}
          data={[...entries]}
          isLoading={isFetching}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching}
          totalData={data?.totalEntries ?? 0}
          totalPages={data?.totalPages ?? 0}
          columns={reference4GColumns}
          emptyFilter={emptyReference4GFilters}
          filterOptions={fourGFilters}
        />
      </>
    );
  }
  const entries: readonly Reference5GRecord[] = data?.network === "5g" ? data.entries : [];
  return (
    <>
      {tabLine}
      {errorMessage}
      <Components.EstablishedTable<Reference5GRecord>
        {...tableProps}
        data={[...entries]}
        isLoading={isFetching}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        totalData={data?.totalEntries ?? 0}
        totalPages={data?.totalPages ?? 0}
        columns={reference5GColumns}
        emptyFilter={emptyReference5GFilters}
        filterOptions={fiveGFilters}
      />
    </>
  );
}
