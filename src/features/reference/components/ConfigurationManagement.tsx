import * as Components from "@/components";
import { TCmZteData } from "@/types";
import * as Shared from "@/shared";
import useTable from "@/shared/hooks/use-table";
import { useCmZteFetcher } from "../reference.hooks";

export function ConfigurationManagement({
  dateRange,
}: {
  dateRange: { from: number; to: number };
}) {
  const { ...tableProps } = useTable({
    filterOptions: Shared.DATA_REFERENCE_2G_FILTER_OPTIONS,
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
      filterOptions={Shared.DATA_REFERENCE_2G_FILTER_OPTIONS}
    />
  );
}
