import { EstablishedTable } from "@/components";
import PageLayout from "@/components/layout/page-layout";
import {
  DATA_COMPLETENESS_FILTER_OPTIONS,
  DataQualityCompletenessColumn,
  EMPTY_DATA_COMPLETENESS_FILTERS,
  useTable,
} from "@/shared";
import { useState } from "react";
import { AddConnectorModal } from "./add-connector-modal";
// import { useCdc } from "../cdc.hooks";

export default function CDCConnectorPage() {
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    // from 1 days ago until now
    from: Date.now() - 1 * 24 * 60 * 60 * 1000,
    to: Date.now(),
  }));

  // const { data } = useCdc();

  const tableProps = useTable({
    dateRange,
    filterOptions: DATA_COMPLETENESS_FILTER_OPTIONS,
    emptyFilter: EMPTY_DATA_COMPLETENESS_FILTERS,
  });

  return (
    <PageLayout
      id="cdc-connector"
      title="CDC Connector"
      dateRange={dateRange}
      setDateRange={setDateRange}
      tableProps={tableProps}
    >
      <div className="flex w-full justify-end pr-6">
        <AddConnectorModal />
      </div>
      <EstablishedTable
        {...tableProps}
        data={[]}
        // totalPages={data?.data?.totalPages as number}
        // totalData={data?.data?.totalElements as number}
        totalPages={10}
        totalData={10}
        columns={DataQualityCompletenessColumn}
        emptyFilter={EMPTY_DATA_COMPLETENESS_FILTERS}
        filterOptions={DATA_COMPLETENESS_FILTER_OPTIONS}
      />
    </PageLayout>
  );
}
