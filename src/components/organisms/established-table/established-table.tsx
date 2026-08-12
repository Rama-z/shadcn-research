import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ListFilter,
  Search,
  Settings,
  CircleX,
  SearchX,
  Folder,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";

import { cn } from "@/lib";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import * as Components from "@/components";
import { TFilterOptions, TFilters, TTableColumn } from "@/shared";

import useEstablishedTable from "./hooks";
import { TEstablishedTableProps, TFilterKey } from "./types";
import { CompletionBar, FilterSheet, Pagination, SortableHeader, TableOptions } from "./components";

export function EstablishedTable<D>({
  showTableOptions = false,
  ...props
}: TEstablishedTableProps<D>) {
  const { isCollapsed, getPageNumbers, tableOptionsOpen, setTableOptionsOpen } =
    useEstablishedTable({
      ...props,
    });

  // Column visibility state — starts with all columns from props
  const [visibleColumns, setVisibleColumns] = useState<TTableColumn<D>[]>(props.columns);

  // Sync visible columns when props.columns changes identity.
  // setVisibleColumns is kept out of useEffect to avoid cascading renders.
  const [prevColumns, setPrevColumns] = useState(props.columns);
  if (props.columns !== prevColumns) {
    setPrevColumns(props.columns);
    setVisibleColumns(props.columns);
  }

  // Calling props.handleReset is a legitimate side-effect (external callback),
  // so useEffect is correct here. Only keep the non-setState call inside it.
  useEffect(() => {
    props?.handleReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props?.columns]);

  const activeFilters = Object?.entries(props?.draft as TFilters<TFilterOptions>)?.filter(
    ([_, value]) => value?.length > 0
  );
  const hasSearchQuery = Boolean(props?.searchQuery?.trim());
  const isLoading = Boolean(props?.isLoading);

  function formatDate(timestamp: number): string {
    const normalizedTimestamp = timestamp?.toString().length === 10 ? timestamp * 1000 : timestamp;

    const date = new Date(normalizedTimestamp);

    const day = String(date.getDate()).padStart(2, "0");
    const month = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ][date.getMonth()];
    const year = date.getFullYear();

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${day} ${month} ${year} ${hours}:${minutes}:${seconds}`;
  }

  function formatUtcDate(timestamp: number): string {
    const normalizedTimestamp = timestamp?.toString().length === 10 ? timestamp * 1000 : timestamp;

    const date = new Date(normalizedTimestamp);

    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ][date.getUTCMonth()];
    const year = date.getUTCFullYear();

    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    const seconds = String(date.getUTCSeconds()).padStart(2, "0");

    return `${day} ${month} ${year} ${hours}:${minutes}:${seconds}`;
  }

  function formatDuration(milliseconds: number): string {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes === 0) {
      return `${seconds}s`;
    }

    return `${minutes}m ${seconds}s`;
  }

  function renderCellValue(row: D, col: TTableColumn<D>) {
    const value = row[col.key as keyof D];

    if (col.render) {
      return col.render(row);
    }

    if (col.cellVariant === "completionBar") {
      const numericValue = Number(value);

      return Number.isFinite(numericValue) ? <CompletionBar value={numericValue} /> : "-";
    }

    if (col.cellVariant === "connectorLink") {
      const connectorName = String(value ?? "-");
      const detailPath =
        col.key === "sourceConnectorName" ? "/cdc-connector/source" : "/cdc-connector/destination";

      if (connectorName === "-") {
        return connectorName;
      }

      return detailPath === "/cdc-connector/source" ? (
        <Link
          to="/cdc-connector/source"
          search={{ connector: connectorName }}
          className="text-blue-500 hover:text-blue-600 hover:underline"
        >
          {connectorName}
        </Link>
      ) : (
        <Link
          to="/cdc-connector/destination"
          search={{ connector: connectorName }}
          className="text-blue-500 hover:text-blue-600 hover:underline"
        >
          {connectorName}
        </Link>
      );
    }

    if (col.cellVariant === "connectorStatus") {
      const status = String(value ?? "");
      const isRunning = status.toLowerCase() === "running";
      const isPaused = status.toLowerCase() === "paused";

      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-white",
            isRunning && "bg-teal-600",
            isPaused && "bg-red-500",
            !isRunning && !isPaused && "bg-muted-foreground"
          )}
        >
          {isRunning ? <Play className="h-3 w-3 fill-current" /> : <Pause className="h-3 w-3" />}
          {status || "-"}
        </span>
      );
    }

    if (col.cellVariant === "connectorAction") {
      return <MoreHorizontal className="text-muted-foreground h-5 w-5" />;
    }

    if (col.cellVariant === "truncatedText") {
      const textValue =
        typeof value === "string" && value.trim() === "" ? "-" : String(value ?? "-");

      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="block w-[220px] max-w-[220px] truncate" tabIndex={0}>
              {textValue}
            </span>
          </TooltipTrigger>
          <TooltipContent className="bg-general-background max-w-sm break-all">
            {textValue}
          </TooltipContent>
        </Tooltip>
      );
    }

    if (col.format === "date") {
      return formatDate(value as number);
    }

    if (col.format === "date-utc") {
      return formatUtcDate(value as number);
    }

    if (col.format === "duration") {
      return formatDuration(value as number);
    }

    if (typeof value === "string" && value.trim() === "") {
      return "-";
    }

    return (value as React.ReactNode) ?? "-";
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3">
        <div className="relative max-w-sm min-w-[200px] flex-1">
          <Components.Input
            placeholder="Type your keyword here"
            value={props?.searchQuery}
            onChange={(e) => {
              props?.handleSearch?.(e);
              props?.setCurrentPage(1);
            }}
            className="pr-9"
          />
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
        </div>
        <div className="flex items-center gap-2">
          {props.onRefresh && (
            <Components.Button
              variant="outline"
              size="icon"
              onClick={props.onRefresh}
              disabled={props.isRefreshing}
              aria-label="Refresh table data"
              title="Refresh data"
            >
              <RefreshCw className={cn("h-4 w-4", { "animate-spin": props.isRefreshing })} />
            </Components.Button>
          )}
          <Components.Button
            variant="outline"
            size="default"
            className={cn("gap-2", { hidden: !showTableOptions })}
            onClick={() => setTableOptionsOpen(true)}
          >
            <Settings className="h-4 w-4" />
            Table Options
            {/* <Badge
              variant="outline"
              className="flex h-5 w-5 items-center justify-center rounded-full border-none bg-red-500 p-0 text-[10px] text-white"
            >
              24
            </Badge> */}
          </Components.Button>
          <Components.Button
            variant="outline"
            size="default"
            className="gap-2"
            onClick={() => props.handleOpenChange(true)}
          >
            <ListFilter className="h-4 w-4" />
            Filter
          </Components.Button>
        </div>
      </div>

      {/* Badge, show filter applied */}
      <div className="flex flex-wrap gap-2">
        {activeFilters.map(([key, values]) => (
          <div key={key} className="flex items-center gap-2 pb-3 pl-6">
            <Badge variant="secondary">
              <span className="font-medium">{key}:</span>
              {values.map((value, index) => (
                <span key={value}>
                  &nbsp;{value}
                  {values.length === index + 1 ? "" : ","}
                </span>
              ))}
              &nbsp;&nbsp;
              <CircleX
                className="cursor-pointer"
                onClick={() => {
                  props?.removePartialFilter(key as TFilterKey<TFilterOptions>);
                }}
                size={15}
              />
            </Badge>
          </div>
        ))}
      </div>

      {/* ── Table ────────────────────────────────────── */}
      <div
        className={cn(
          "border-border mx-6 overflow-hidden rounded-xl border",
          isCollapsed ? "w-[calc(100vw-11.9rem)]" : "w-[calc(100vw-22.5rem)]"
        )}
      >
        <TooltipProvider delayDuration={150}>
          <Components.Table>
            <Components.TableHeader>
              <Components.TableRow className="hover:bg-transparent">
                {visibleColumns?.map((col) => (
                  <Components.TableHead key={col.key as string} className={col.className}>
                    <SortableHeader
                      label={col.label}
                      sortKey={col.key as string}
                      currentSort={props?.sort as { key: string; dir: "asc" | "desc" | null }}
                      onSort={props?.handleSort}
                      sortable={col?.sortable}
                    />
                  </Components.TableHead>
                ))}
                {/* <Components.TableHead>
                <SortableHeader
                  label="Completion"
                  sortKey="completion"
                  currentSort={sort}
                  onSort={handleSort}
                />
              </Components.TableHead> */}
              </Components.TableRow>
            </Components.TableHeader>
            <Components.TableBody>
              {isLoading ? (
                <Components.TableRow>
                  <Components.TableCell
                    colSpan={visibleColumns?.length}
                    className="text-center"
                    style={{ height: `${props.rowsPerPage * 48.05}px` }}
                  >
                    <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-3 px-6 text-sm">
                      <Loader2 className="text-general-foreground h-6 w-6 animate-spin" />
                      <span>Loading data...</span>
                    </div>
                  </Components.TableCell>
                </Components.TableRow>
              ) : props?.data?.length === 0 ? (
                <Components.TableRow>
                  <Components.TableCell
                    colSpan={visibleColumns?.length}
                    className="h-80 text-center"
                  >
                    <div className="flex h-full flex-col items-center justify-center px-6">
                      <div className="bg-muted mb-5 flex h-12 w-12 items-center justify-center rounded-lg">
                        {hasSearchQuery ? (
                          <SearchX className="text-general-foreground h-6 w-6" />
                        ) : (
                          <Folder className="text-general-foreground h-6 w-6" />
                        )}
                      </div>
                      <p className="text-general-foreground text-md font-semibold">
                        {hasSearchQuery ? "We couldn't find a match" : "It's a bit empty here"}
                      </p>
                      <p className="text-muted-foreground max-w-s mt-2 text-sm leading-6">
                        {hasSearchQuery
                          ? "Your search didn't return any matches. Take a moment to review your typing or try using more general terms to see more results."
                          : "There's currently no data associated with this workspace."}
                      </p>
                    </div>
                  </Components.TableCell>
                </Components.TableRow>
              ) : (
                props?.data?.map((row) => (
                  <Components.TableRow key={(row as { id: number }).id}>
                    {visibleColumns?.map((col) => (
                      <Components.TableCell
                        key={col.key as string}
                        className={cn("h-12 text-sm", col.className)}
                      >
                        {renderCellValue(row, col)}
                      </Components.TableCell>
                    ))}
                  </Components.TableRow>
                ))
              )}
            </Components.TableBody>
          </Components.Table>
        </TooltipProvider>

        {/* ── Pagination ────────────────────────────────────── */}
        <Pagination
          rowsPerPage={props?.rowsPerPage}
          setRowsPerPage={props?.setRowsPerPage}
          setCurrentPage={props?.setCurrentPage}
          currentPage={props?.currentPage}
          getPageNumbers={getPageNumbers}
          totalPages={props?.totalPages}
          totalData={props?.totalData}
        />
      </div>

      {/* ── Filter Sheet ────────────────────────────────────── */}
      <FilterSheet
        handleApply={props?.handleApply}
        handleOpenChange={props?.handleOpenChange}
        handleReset={props?.handleReset}
        filterKeys={props?.filterKeys}
        draft={props?.tempDraft}
        toggleValue={props?.toggleValue}
        open={props?.filterSheetOpen}
        filterOptions={props.filterOptions}
      />

      {/* ── Table Options ────────────────────────────────────── */}
      <TableOptions
        open={tableOptionsOpen}
        onOpenChange={setTableOptionsOpen}
        columns={props.columns}
        onApply={setVisibleColumns}
      />
    </>
  );
}
