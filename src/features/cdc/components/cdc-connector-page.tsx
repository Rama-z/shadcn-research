import { EstablishedTable } from "@/components";
import { Button } from "@/components/ui/button";
import SelectDropdown from "@/components/composite/select-dropdown";
import PageLayout from "@/components/layout/page-layout";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  CDC_CONNECTOR_FILTER_OPTIONS,
  CdcConnectorColumn,
  EMPTY_CDC_CONNECTOR_FILTERS,
  useTable,
} from "@/shared";
import type { TCdcConnectorData } from "@/types";
import {
  ChevronRight,
  CircleAlert,
  Copy,
  Loader2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DatabaseAwareSourceConnectorModal } from "./add-connector-modal-database-aware";
import { DatabaseAwareDestinationConnectorModal } from "./add-destination-connector-modal-database-aware";
import {
  useCdcConnectors,
  useCdcConnectorStatus,
  useDeleteCdcConnectorMutation,
  usePauseCdcConnectorMutation,
  useRestartCdcConnectorMutation,
  useResumeCdcConnectorMutation,
} from "../cdc.hooks";

export default function CDCConnectorPage() {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [destinationModalOpen, setDestinationModalOpen] = useState(false);
  const [editConnector, setEditConnector] = useState<{
    name: string;
    isDestination: boolean;
    sourceName: string;
  } | null>(null);
  const [dateRange, setDateRange] = useState<{ from: number; to: number }>(() => ({
    // from 1 days ago until now
    from: Date.now() - 1 * 24 * 60 * 60 * 1000,
    to: Date.now(),
  }));

  const {
    data: cdcConnectorsData,
    isFetching: isFetchingCdcConnectors,
    refetch: refetchCdcConnectors,
  } = useCdcConnectors();

  const connectorRows = useMemo(
    () => cdcConnectorsData?.data.content ?? [],
    [cdcConnectorsData?.data.content]
  );
  const filterOptions = useMemo(
    () => ({
      ...CDC_CONNECTOR_FILTER_OPTIONS,
      sourceConnectorName: {
        ...CDC_CONNECTOR_FILTER_OPTIONS.sourceConnectorName,
        options: getUniqueConnectorValues(connectorRows, "sourceConnectorName"),
      },
      destinationConnectorName: {
        ...CDC_CONNECTOR_FILTER_OPTIONS.destinationConnectorName,
        options: getUniqueConnectorValues(connectorRows, "destinationConnectorName"),
      },
    }),
    [connectorRows]
  );
  const tableProps = useTable({
    dateRange,
    filterOptions,
    emptyFilter: EMPTY_CDC_CONNECTOR_FILTERS,
  });
  const columns = useMemo(
    () =>
      CdcConnectorColumn.map((column) =>
        column.key === "status"
          ? {
              ...column,
              render: (row: TCdcConnectorData) => <CdcConnectorStatusPopover row={row} />,
            }
          : column.key === "action"
            ? {
              ...column,
              render: (row: TCdcConnectorData) => (
                <CdcConnectorActionMenu
                  row={row}
                  onActionComplete={refetchCdcConnectors}
                  onEdit={(edit) => {
                    setEditConnector(edit);
                    if (edit.isDestination) setDestinationModalOpen(true);
                    else setSourceModalOpen(true);
                  }}
                />
              ),
              }
            : column
      ),
    [refetchCdcConnectors]
  );

  const filteredRows = useMemo(
    () => getVisibleConnectorRows(connectorRows, tableProps),
    [connectorRows, tableProps]
  );

  const totalData = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalData / tableProps.rowsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (tableProps.currentPage - 1) * tableProps.rowsPerPage;
    return filteredRows.slice(start, start + tableProps.rowsPerPage);
  }, [filteredRows, tableProps.currentPage, tableProps.rowsPerPage]);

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

  const isConnectorModalOpen = sourceModalOpen || destinationModalOpen;
  const shouldShowTableLoading = isFetchingCdcConnectors && !isConnectorModalOpen;

  const handleSourceModalOpenChange = (isOpen: boolean) => {
    setSourceModalOpen(isOpen);

    if (!isOpen) {
      setEditConnector(null);
      void refetchCdcConnectors();
    }
  };

  const handleDestinationModalOpenChange = (isOpen: boolean) => {
    setDestinationModalOpen(isOpen);

    if (!isOpen) {
      setEditConnector(null);
      void refetchCdcConnectors();
    }
  };

  return (
    <PageLayout
      id="cdc-connector"
      title="CDC Connector"
      dateRange={dateRange}
      setDateRange={setDateRange}
      tableProps={tableProps}
      showDateRange={false}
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
              <div className="bg-general-primary hover:bg-general-primary/95 flex h-9 min-w-[140px] items-center gap-2 rounded-md py-1 pr-3 pl-4 text-sm text-white shadow-2xs transition-colors">
                <Plus className="h-5 w-5 text-white" />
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
        <DatabaseAwareSourceConnectorModal
          key={`source-${editConnector?.isDestination ? "create" : editConnector?.name ?? "create"}`}
          open={sourceModalOpen}
          onOpenChange={handleSourceModalOpenChange}
          editConnectorName={editConnector?.isDestination ? undefined : editConnector?.name}
        />
        <DatabaseAwareDestinationConnectorModal
          key={`destination-${editConnector?.isDestination ? editConnector.name : "create"}`}
          open={destinationModalOpen}
          onOpenChange={handleDestinationModalOpenChange}
          editConnectorName={editConnector?.isDestination ? editConnector.name : undefined}
          editSourceName={editConnector?.sourceName}
        />
      </div>

      <EstablishedTable
        {...tableProps}
        data={paginatedRows}
        isLoading={shouldShowTableLoading}
        onRefresh={() => void refetchCdcConnectors()}
        isRefreshing={shouldShowTableLoading}
        totalPages={totalPages}
        totalData={totalData}
        columns={columns}
        emptyFilter={EMPTY_CDC_CONNECTOR_FILTERS}
        filterOptions={filterOptions}
      />
    </PageLayout>
  );
}

function CdcConnectorStatusPopover({ row }: { row: TCdcConnectorData }) {
  const [open, setOpen] = useState(false);
  const connectorName =
    row.destinationConnectorName && row.destinationConnectorName !== "-"
      ? row.destinationConnectorName
      : row.sourceConnectorName;
  const statusQuery = useCdcConnectorStatus(
    { name: connectorName },
    open && Boolean(connectorName && connectorName !== "-")
  );
  const status = row.status || "Unknown";
  const runtimeStatus = statusQuery.data?.data;

  const copyStatusJson = async () => {
    if (!statusQuery.data) return;

    try {
      await copyTextToClipboard(JSON.stringify(statusQuery.data, null, 2));
      toast.success("Status JSON copied to clipboard");
    } catch {
      toast.error("Failed to copy status JSON");
    }
  };

  if (!connectorName || connectorName === "-") {
    return <ConnectorStatusBadge status={status} />;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`View runtime status for ${connectorName}`}
        >
          <ConnectorStatusBadge status={status} interactive />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="center"
        className="bg-general-background z-[70] w-[min(26rem,calc(100vw-2rem))] space-y-4 rounded-xl p-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold">Connector runtime status</p>
            <p className="text-muted-foreground truncate text-xs">{connectorName}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!statusQuery.data}
            onClick={() => void copyStatusJson()}
            aria-label="Copy connector status JSON"
            title="Copy status JSON"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>

        {statusQuery.isLoading && (
          <div className="text-muted-foreground flex items-center gap-2 py-3 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading latest status...
          </div>
        )}

        {statusQuery.isError && (
          <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{statusQuery.error instanceof Error ? statusQuery.error.message : "Failed to load connector status"}</p>
          </div>
        )}

        {runtimeStatus && (
          <div className="space-y-4">
            <section className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium tracking-wide uppercase">Connector</p>
                <RuntimeStateBadge state={runtimeStatus.connector.state} />
              </div>
              <StatusMeta label="Worker ID" value={runtimeStatus.connector.worker_id} />
              <StatusMeta label="Version" value={runtimeStatus.connector.version} />
              <StatusMeta label="Type" value={runtimeStatus.type} />
              {runtimeStatus.connector.state.toLowerCase() === "failed" &&
                runtimeStatus.connector.trace && (
                  <div className="space-y-1.5">
                    <p className="text-muted-foreground text-xs font-medium">Connector error trace</p>
                    <pre className="max-h-48 overflow-auto rounded-md bg-muted p-2 text-xs leading-relaxed whitespace-pre-wrap">
                      {runtimeStatus.connector.trace}
                    </pre>
                  </div>
                )}
            </section>

            <section className="space-y-3">
              <p className="text-xs font-medium tracking-wide uppercase">
                Tasks ({runtimeStatus.tasks?.length ?? 0})
              </p>
              {runtimeStatus.tasks?.length ? (
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {runtimeStatus.tasks.map((task) => (
                    <div key={task.id} className="space-y-3 rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium">Task {task.id}</p>
                        <RuntimeStateBadge state={task.state} />
                      </div>
                      <StatusMeta label="Worker ID" value={task.worker_id} />
                      <StatusMeta label="Version" value={task.version} />
                      {task.trace && (
                        <div className="space-y-1.5">
                          <p className="text-muted-foreground text-xs font-medium">Error trace</p>
                          <pre className="max-h-36 overflow-auto rounded-md bg-muted p-2 text-xs leading-relaxed whitespace-pre-wrap">
                            {task.trace}
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
                  No task status was returned for this connector.
                </p>
              )}
            </section>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

async function copyTextToClipboard(text: string) {
  let clipboardError: unknown;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch (error) {
    // Continue with the legacy fallback when the browser blocks the modern API.
    clipboardError = error;
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.top = "0";
  textArea.style.left = "-9999px";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);

  try {
    textArea.focus();
    textArea.select();

    if (document.execCommand("copy")) return;
  } finally {
    textArea.remove();
  }

  throw clipboardError instanceof Error
    ? clipboardError
    : new Error("Clipboard access is not available in this browser");
}

function ConnectorStatusBadge({ status, interactive = false }: { status: string; interactive?: boolean }) {
  const normalizedStatus = status.toLowerCase();
  const isRunning = normalizedStatus === "running";
  const isPaused = normalizedStatus === "paused";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-white ${
        isRunning ? "bg-teal-600" : isPaused ? "bg-red-500" : "bg-muted-foreground"
      } ${interactive ? "cursor-pointer transition-opacity hover:opacity-85" : ""}`}
    >
      {isRunning ? <Play className="h-3 w-3 fill-current" /> : <Pause className="h-3 w-3" />}
      {status}
    </span>
  );
}

function RuntimeStateBadge({ state }: { state: string }) {
  const normalizedState = state.toLowerCase();
  const colorClass = normalizedState === "running"
    ? "bg-teal-100 text-teal-700"
    : normalizedState === "failed"
      ? "bg-red-100 text-red-700"
      : normalizedState === "paused"
        ? "bg-amber-100 text-amber-700"
        : "bg-muted text-muted-foreground";

  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>{state || "Unknown"}</span>;
}

function StatusMeta({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 text-xs">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right break-all">{value || "-"}</span>
    </div>
  );
}

function getUniqueConnectorValues(
  rows: TCdcConnectorData[],
  key: "sourceConnectorName" | "destinationConnectorName"
) {
  return [...new Set(rows.map((row) => row[key].trim()).filter((value) => value && value !== "-"))];
}

function CdcConnectorActionMenu({
  row,
  onActionComplete,
  onEdit,
}: {
  row: TCdcConnectorData;
  onActionComplete: () => unknown;
  onEdit: (edit: { name: string; isDestination: boolean; sourceName: string }) => void;
}) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [statusOverride, setStatusOverride] = useState<string | null>(null);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const connectorName =
    row.destinationConnectorName && row.destinationConnectorName !== "-"
      ? row.destinationConnectorName
      : row.sourceConnectorName;
  const isDestination = connectorName === row.destinationConnectorName;
  const status = statusOverride ?? row.status;
  const isPaused = status.toLowerCase() === "paused";
  const pauseMutation = usePauseCdcConnectorMutation();
  const resumeMutation = useResumeCdcConnectorMutation();
  const restartMutation = useRestartCdcConnectorMutation();
  const deleteMutation = useDeleteCdcConnectorMutation();
  const isUpdating =
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    restartMutation.isPending ||
    deleteMutation.isPending;

  const handlePauseResume = async () => {
    const action = isPaused ? "resume" : "pause";

    try {
      if (isPaused) {
        await resumeMutation.mutateAsync({ name: connectorName, connectUrl: "" });
      } else {
        await pauseMutation.mutateAsync({ name: connectorName, connectUrl: "" });
      }

      setStatusOverride(action === "pause" ? "Paused" : "Running");
      toast.success(`Connector ${action}d successfully`);
      void onActionComplete();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Failed to ${action} connector`);
    }
  };

  const handleRestart = async () => {
    try {
      await restartMutation.mutateAsync({ name: connectorName, connectUrl: "" });
      toast.success("Connector restart requested successfully");
      void onActionComplete();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to restart connector");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ name: connectorName, connectUrl: "" });
      setDeleteConfirmationOpen(false);
      toast.success("Connector deleted successfully");
      void onActionComplete();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete connector");
    }
  };

  const handleEdit = () => {
    setOptionsOpen(false);
    onEdit({ name: connectorName, isDestination, sourceName: row.sourceConnectorName });
  };

  return (
    <Dialog open={deleteConfirmationOpen} onOpenChange={setDeleteConfirmationOpen}>
      <DropdownMenu open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={optionsTriggerRef}
            variant="ghost"
            size="icon-sm"
            aria-label={`Connector actions for ${connectorName}`}
          >
            <MoreHorizontal className="text-muted-foreground h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="bg-general-background w-48 rounded-xl p-2 shadow-lg"
        >
          <DropdownMenuItem
            className="gap-3 px-3 py-2.5"
            disabled={isUpdating}
            onSelect={() => void handlePauseResume()}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            {isUpdating ? "Updating..." : isPaused ? "Resume" : "Pause"}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5" onSelect={handleEdit}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="gap-3 px-3 py-2.5"
            disabled={isUpdating}
            onSelect={() => void handleRestart()}
          >
            <RotateCcw className="h-4 w-4" />
            {restartMutation.isPending ? "Restarting..." : "Restart"}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="gap-3 px-3 py-2.5 text-red-500 focus:bg-red-50 focus:text-red-600"
            disabled={isUpdating}
            onSelect={() => {
              setOptionsOpen(false);
              requestAnimationFrame(() => setDeleteConfirmationOpen(true));
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogContent
        className="sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          optionsTriggerRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Delete connector?</DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm leading-6">
          This permanently removes{" "}
          <span className="text-foreground font-semibold">{connectorName}</span> and all of its
          tasks. This action cannot be undone.
        </p>
        <DialogFooter className="mt-4">
          <Button
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => setDeleteConfirmationOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => void handleDelete()}
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete connector"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function getVisibleConnectorRows(
  rows: TCdcConnectorData[],
  tableProps: ReturnType<typeof useTable>
) {
  const searchQuery = tableProps.searchQuery.trim().toLowerCase();

  const searchedRows = searchQuery
    ? rows.filter((row) =>
        [
          row.source,
          row.sourceConnectorName,
          row.destinationType,
          row.destinationConnectorName,
          row.status,
          row.topicKafka,
        ].some((value) => value.toLowerCase().includes(searchQuery))
      )
    : rows;

  const filteredRows = searchedRows.filter((row) => {
    return Object.entries(tableProps.draft).every(([key, selectedValues]) => {
      if (!selectedValues.length) return true;

      const rowValue = String(row[key as keyof TCdcConnectorData] ?? "").toLowerCase();

      return selectedValues.some((selectedValue) => selectedValue.toLowerCase() === rowValue);
    });
  });

  if (!tableProps.sort.key || !tableProps.sort.dir) {
    return filteredRows;
  }

  return [...filteredRows].sort((left, right) => {
    const leftValue = String(left[tableProps.sort.key as keyof TCdcConnectorData] ?? "");
    const rightValue = String(right[tableProps.sort.key as keyof TCdcConnectorData] ?? "");
    const comparison = leftValue.localeCompare(rightValue, undefined, {
      numeric: true,
      sensitivity: "base",
    });

    return tableProps.sort.dir === "asc" ? comparison : -comparison;
  });
}
