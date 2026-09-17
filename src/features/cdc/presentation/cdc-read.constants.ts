import type { TFilterOptions, TFilters, TTableColumn } from "@/shared";

import type { CdcConnectorRow } from "./cdc-read.view-model";

export const CDC_CONNECTOR_COLUMNS: TTableColumn<CdcConnectorRow>[] = [
  { key: "source", label: "Source" },
  { key: "sourceConnectorName", label: "Connector Source Name" },
  { key: "destinationType", label: "Destination Type" },
  { key: "destinationConnectorName", label: "Connector Destination Name" },
  { key: "topicKafka", label: "Topic Kafka", className: "min-w-[280px]" },
  { key: "status", label: "Connector Status", cellVariant: "connectorStatus" },
  { key: "action", label: "Action", cellVariant: "connectorAction", sortable: false },
];

export const CDC_CONNECTOR_FILTER_OPTIONS = {
  sourceConnectorName: {
    label: "Connector Source",
    options: [],
    variant: "dropdown",
    multiple: true,
    showBadge: true,
  },
  destinationConnectorName: {
    label: "Connector Destination",
    options: [],
    variant: "dropdown",
    multiple: true,
    showBadge: true,
  },
  status: {
    label: "Status",
    options: ["Running", "Paused", "Failed"],
    variant: "checkbox",
    multiple: true,
    showBadge: true,
  },
} as const satisfies TFilterOptions;

export const EMPTY_CDC_CONNECTOR_FILTERS: TFilters<typeof CDC_CONNECTOR_FILTER_OPTIONS> = {
  sourceConnectorName: [],
  destinationConnectorName: [],
  status: [],
};
