import { EstablishedTable } from "@/components";
import SelectDropdown from "@/components/composite/select-dropdown";
import PageLayout from "@/components/layout/page-layout";
import {
  DATA_COMPLETENESS_FILTER_OPTIONS,
  DataQualityCompletenessColumn,
  EMPTY_DATA_COMPLETENESS_FILTERS,
  useTable,
} from "@/shared";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { AddConnectorModal } from "./add-connector-modal";
import { AddDestinationConnectorModal } from "./add-destination-connector-modal";
// import { useCdc } from "../cdc.hooks";

export default function CDCConnectorPage() {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [destinationModalOpen, setDestinationModalOpen] = useState(false);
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

  const handleCreateConnectorType = (value: string) => {
    setCreateMenuOpen(false);

    if (value === "source") {
      setSourceModalOpen(true);
      return;
    }

    if (value === "destination") {
      setDestinationModalOpen(true);
    }
  };

  return (
    <PageLayout
      id="cdc-connector"
      title="CDC Connector"
      dateRange={dateRange}
      setDateRange={setDateRange}
      tableProps={tableProps}
    >
      <div className="flex w-full justify-end pr-6">
        <div>
          <SelectDropdown
            value=""
            open={createMenuOpen}
            onOpenChange={setCreateMenuOpen}
            onChange={handleCreateConnectorType}
            hideArrow
            placeholder={
              <div className="bg-general-primary text-general-background hover:bg-general-primary/95 flex h-9 min-w-[140px] items-center gap-2 rounded-md py-1 pr-3 pl-4 text-sm shadow-2xs transition-colors">
                <Plus className="text-general-background h-5 w-5" />
                <span>Create New</span>
              </div>
            }
            options={[
              {
                value: "source",
                label: "Source",
                trailingIcon: <ChevronRight className="text-muted-foreground h-5 w-5" />,
              },
              {
                value: "destination",
                label: "Destination",
                trailingIcon: <ChevronRight className="text-muted-foreground h-5 w-5" />,
              },
            ]}
            className="mt-5 h-auto border-0 bg-transparent p-0 shadow-none hover:bg-transparent focus-visible:ring-0"
            contentClassName="bg-general-background rounded-xl min-w-[80px] "
            itemClassName="cursor-pointer rounded-lg px-4 py-3 [&>span:last-child]:block [&>span:last-child]:w-full"
          />
        </div>
        <AddConnectorModal open={sourceModalOpen} onOpenChange={setSourceModalOpen} />
        <AddDestinationConnectorModal
          open={destinationModalOpen}
          onOpenChange={setDestinationModalOpen}
        />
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
