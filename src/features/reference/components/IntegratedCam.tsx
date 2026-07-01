import { useMemo, useState } from "react";

import * as Shared from "@/shared";
import * as Components from "@/components";
import { T4GData, T5GData, T2GData } from "@/types";

import { useICamFetcher } from "../reference.hooks";
import { TNetworkTab } from "../reference.types";

export function IntegratedCam({ dateRange }: { dateRange: { from: number; to: number } }) {
  const [activeTab, setActiveTab] = useState<TNetworkTab>("2G");

  const filterOptions = useMemo(() => {
    switch (activeTab) {
      case "2G":
        return Shared.DATA_REFERENCE_2G_FILTER_OPTIONS;
      case "4G":
        return Shared.DATA_REFERENCE_4G_FILTER_OPTIONS;
      case "5G":
        return Shared.DATA_REFERENCE_5G_FILTER_OPTIONS;
    }
  }, [activeTab]);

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
    dateRange,
  });

  const { data: iCamData } = useICamFetcher({
    type: activeTab,
    params: tableProps?.queryParams,
  });

  const fullData = iCamData?.data?.content;

  const handleTabChange = (tab: TNetworkTab) => {
    setActiveTab(tab);
  };

  const tabLine = (
    <Components.Tabs defaultValue="2G" className="px-6">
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
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference2GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_2G_FILTERS}
            filterOptions={Shared.DATA_REFERENCE_2G_FILTER_OPTIONS}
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
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference4GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_2G_FILTERS}
            filterOptions={Shared.DATA_REFERENCE_2G_FILTER_OPTIONS}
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
            totalData={iCamData?.data?.totalElements as number}
            totalPages={iCamData?.data?.totalPages as number}
            columns={Shared.Reference5GNetworkColumns}
            emptyFilter={Shared.EMPTY_DATA_REFERENCE_5G_FILTERS}
            filterOptions={Shared.DATA_REFERENCE_5G_FILTER_OPTIONS}
          />
        </>
      );
  }
}
