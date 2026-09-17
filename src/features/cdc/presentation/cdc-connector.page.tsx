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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTable } from "@/shared";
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
import { Link } from "@tanstack/react-router";
import { DatabaseAwareSourceConnectorModal } from "./cdc-source-modal";
import { DatabaseAwareDestinationConnectorModal } from "./cdc-destination-modal";
import { useCdcConnectors } from "./cdc-form.hooks";
import {
  useCdcConnectorController,
  useCdcConnectorStatus,
} from "./cdc-runtime.hooks";
import {
  CDC_CONNECTOR_COLUMNS,
  CDC_CONNECTOR_FILTER_OPTIONS,
  EMPTY_CDC_CONNECTOR_FILTERS,
} from "./cdc-read.constants";
import { toCdcConnectorRows, type CdcConnectorRow } from "./cdc-read.view-model";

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
    isError: isCdcConnectorsError,
    isFetching: isFetchingCdcConnectors,
    refetch: refetchCdcConnectors,
  } = useCdcConnectors();

  const connectorRows = useMemo(
    () => toCdcConnectorRows(cdcConnectorsData ?? []),
    [cdcConnectorsData]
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
      CDC_CONNECTOR_COLUMNS.map((column) =>
        column.key === "sourceConnectorName"
          ? {
              ...column,
              render: (row: CdcConnectorRow) => (
                <ConnectorDetailLink kind="source" name={row.sourceConnectorName} />
              ),
            }
          : column.key === "destinationConnectorName"
            ? {
                ...column,
                render: (row: CdcConnectorRow) => (
                  <ConnectorDetailLink kind="destination" name={row.destinationConnectorName} />
                ),
              }
            : column.key === "status"
              ? {
                  ...column,
                  render: (row: CdcConnectorRow) => <CdcConnectorStatusPopover row={row} />,
                }
              : column.key === "action"
                ? {
                    ...column,
                    render: (row: CdcConnectorRow) => (
                      <CdcConnectorActionMenu
                        row={row}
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
    []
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
          key={`source-${editConnector?.isDestination ? "create" : (editConnector?.name ?? "create")}`}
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

      {isCdcConnectorsError && !cdcConnectorsData ? (
        <div
          role="alert"
          className="border-border bg-card mx-6 flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border px-6 text-center"
        >
          <p className="text-foreground text-sm font-medium">Unable to load CDC connectors.</p>
          <Button variant="outline" onClick={() => void refetchCdcConnectors()}>
            Retry loading connectors
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {isCdcConnectorsError && cdcConnectorsData && (
            <div
              role="alert"
              className="border-border bg-muted/40 mx-6 flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm"
            >
              <span>Unable to refresh CDC connectors. Showing the last available data.</span>
              <Button variant="outline" size="sm" onClick={() => void refetchCdcConnectors()}>
                Retry refresh
              </Button>
            </div>
          )}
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
        </div>
      )}
    </PageLayout>
  );
}

function ConnectorDetailLink({ kind, name }: { kind: "source" | "destination"; name: string }) {
  if (!name || name === "-") return "-";

  return (
    <Link
      to={kind === "source" ? "/cdc-connector/source" : "/cdc-connector/destination"}
      search={{ connector: name }}
      className="text-blue-500 hover:text-blue-600 hover:underline"
    >
      {name}
    </Link>
  );
}

function CdcConnectorStatusPopover({ row }: { row: CdcConnectorRow }) {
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
  const runtimeStatus = statusQuery.data;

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
          className="focus-visible:ring-ring rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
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
          <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <div className="flex gap-2">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                {statusQuery.error instanceof Error
                  ? statusQuery.error.message
                  : "Failed to load connector status"}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void statusQuery.refetch()}
            >
              Retry runtime status
            </Button>
          </div>
        )}

        {runtimeStatus && (
          <div className="space-y-4">
            <section className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium tracking-wide uppercase">Connector</p>
                <RuntimeStateBadge state={runtimeStatus.rawState} />
              </div>
              <StatusMeta label="Worker ID" value={runtimeStatus.workerId} />
              <StatusMeta label="Version" value={runtimeStatus.version} />
              <StatusMeta label="Type" value={runtimeStatus.type} />
              {runtimeStatus.state === "failed" && runtimeStatus.trace && (
                  <div className="space-y-1.5">
                    <p className="text-muted-foreground text-xs font-medium">
                      Connector error trace
                    </p>
                    <pre className="bg-muted max-h-48 overflow-auto rounded-md p-2 text-xs leading-relaxed whitespace-pre-wrap">
                      {runtimeStatus.trace}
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
                        <RuntimeStateBadge state={task.rawState} />
                      </div>
                      <StatusMeta label="Worker ID" value={task.workerId} />
                      <StatusMeta label="Version" value={task.version} />
                      {task.trace && (
                        <div className="space-y-1.5">
                          <p className="text-muted-foreground text-xs font-medium">Error trace</p>
                          <pre className="bg-muted max-h-36 overflow-auto rounded-md p-2 text-xs leading-relaxed whitespace-pre-wrap">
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

function ConnectorStatusBadge({
  status,
  interactive = false,
}: {
  status: string;
  interactive?: boolean;
}) {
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
  const colorClass =
    normalizedState === "running"
      ? "bg-teal-100 text-teal-700"
      : normalizedState === "failed"
        ? "bg-red-100 text-red-700"
        : normalizedState === "paused"
          ? "bg-amber-100 text-amber-700"
          : "bg-muted text-muted-foreground";

  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
      {state || "Unknown"}
    </span>
  );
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
  rows: CdcConnectorRow[],
  key: "sourceConnectorName" | "destinationConnectorName"
) {
  return [...new Set(rows.map((row) => row[key].trim()).filter((value) => value && value !== "-"))];
}

function CdcConnectorActionMenu({
  row,
  onEdit,
}: {
  row: CdcConnectorRow;
  onEdit: (edit: { name: string; isDestination: boolean; sourceName: string }) => void;
}) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const connectorName =
    row.destinationConnectorName && row.destinationConnectorName !== "-"
      ? row.destinationConnectorName
      : row.sourceConnectorName;
  const isDestination = connectorName === row.destinationConnectorName;
  const controller = useCdcConnectorController({
    target: { name: connectorName },
    rawState: row.status,
  });

  const handleDelete = async () => {
    if (await controller.run("delete")) {
      setDeleteConfirmationOpen(false);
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
          {controller.policy.pause && (
            <DropdownMenuItem
              className="gap-3 px-3 py-2.5"
              disabled={controller.isPending}
              onSelect={() => void controller.run("pause")}
            >
              <Pause className="h-4 w-4" />
              {controller.pendingAction === "pause" ? "Pausing..." : "Pause"}
            </DropdownMenuItem>
          )}
          {controller.policy.resume && (
            <DropdownMenuItem
              className="gap-3 px-3 py-2.5"
              disabled={controller.isPending}
              onSelect={() => void controller.run("resume")}
            >
              <Play className="h-4 w-4" />
              {controller.pendingAction === "resume" ? "Resuming..." : "Resume"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="gap-3 px-3 py-2.5" onSelect={handleEdit}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          {controller.policy.restart && (
            <DropdownMenuItem
              className="gap-3 px-3 py-2.5"
              disabled={controller.isPending}
              onSelect={() => void controller.run("restart")}
            >
              <RotateCcw className="h-4 w-4" />
              {controller.pendingAction === "restart" ? "Restarting..." : "Restart"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="gap-3 px-3 py-2.5 text-red-500 focus:bg-red-50 focus:text-red-600"
            disabled={controller.isPending}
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
            disabled={controller.isPending}
            onClick={() => setDeleteConfirmationOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={controller.isPending}
            onClick={() => void handleDelete()}
          >
            {controller.pendingAction === "delete" ? "Deleting..." : "Delete connector"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function getVisibleConnectorRows(rows: CdcConnectorRow[], tableProps: ReturnType<typeof useTable>) {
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

      const rowValue = String(row[key as keyof CdcConnectorRow] ?? "").toLowerCase();

      return selectedValues.some((selectedValue) => selectedValue.toLowerCase() === rowValue);
    });
  });

  if (!tableProps.sort.key || !tableProps.sort.dir) {
    return filteredRows;
  }

  return [...filteredRows].sort((left, right) => {
    const leftValue = String(left[tableProps.sort.key as keyof CdcConnectorRow] ?? "");
    const rightValue = String(right[tableProps.sort.key as keyof CdcConnectorRow] ?? "");
    const comparison = leftValue.localeCompare(rightValue, undefined, {
      numeric: true,
      sensitivity: "base",
    });

    return tableProps.sort.dir === "asc" ? comparison : -comparison;
  });
}
