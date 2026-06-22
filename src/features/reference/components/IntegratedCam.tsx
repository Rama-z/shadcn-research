import * as React from "react";

import * as Shared from "@/shared";
import { IDataTable } from "@/components/organisms/established-table/types";
import * as Components from "@/components";

import { TNetworkTab } from "@/features/reference";
import { useICamFetcher } from "@/features/reference";

export function IntegratedCams() {
  const [activeTab, setActiveTab] = React.useState<TNetworkTab>("2G");

  const {
    data: iCamData,
    refetch: refetchICamData,
    // isLoading: isTwoGLoading,
    // isError: isTwoGError,
    // error: twoGError,
  } = useICamFetcher({
    type: activeTab,
  });

  const handleTabChange = (value: TNetworkTab) => {
    setActiveTab(value);
  };

  const REFERENCE_TAB_CONFIG = {
    "2G": {
      columns: Shared.Reference2GNetworkColumns,
      filterOptions: Shared.DATA_REFERENCE_2G_FILTER_OPTIONS,
      emptyFilter: Shared.EMPTY_DATA_REFERENCE_2G_FILTERS,
      data: iCamData?.data?.content as IDataTable[],
    },
    "4G": {
      columns: Shared.Reference4GNetworkColumns,
      filterOptions: Shared.DATA_REFERENCE_4G_FILTER_OPTIONS,
      emptyFilter: Shared.EMPTY_DATA_REFERENCE_4G_FILTERS,
      data: iCamData?.data?.content as IDataTable[],
    },
    "5G": {
      columns: Shared.Reference5GNetworkColumns,
      filterOptions: Shared.DATA_REFERENCE_5G_FILTER_OPTIONS,
      emptyFilter: Shared.EMPTY_DATA_REFERENCE_5G_FILTERS,
      data: iCamData?.data?.content as IDataTable[],
    },
  } satisfies Record<
    TNetworkTab,
    {
      columns: unknown;
      filterOptions: unknown;
      emptyFilter: unknown;
      data: unknown;
    }
  >;

  React.useEffect(() => {
    refetchICamData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <>
      {/* Tabs Line */}
      <Components.Tabs defaultValue="2G" className="px-6 pt-4">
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

      {/* ── Toolbar: Search + Filter ─────────────────── */}
      <Components.EstablishedTable<any>
        showTableOptions
        emptyFilter={REFERENCE_TAB_CONFIG[activeTab].emptyFilter}
        filterOptions={REFERENCE_TAB_CONFIG[activeTab].filterOptions}
        columns={REFERENCE_TAB_CONFIG[activeTab].columns}
        data={REFERENCE_TAB_CONFIG[activeTab].data}
      />
    </>
  );
}
