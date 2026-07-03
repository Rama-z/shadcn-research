import { useEffect, useState } from "react";
import { ListFilter, Search, Settings, CircleX } from "lucide-react";

import { cn } from "@/lib";
import { Badge } from "@/components/ui/badge";
import * as Components from "@/components";
import { TFilterOptions, TFilters, TTableColumn } from "@/shared";

import useEstablishedTable from "./hooks";
import { TEstablishedTableProps, TFilterKey } from "./types";
import { FilterSheet, Pagination, SortableHeader, TableOptions } from "./components";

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
  const formattedDateKeys = new Set(["timestamp", "startTime", "endTime"]);
  const formattedDurationKeys = new Set(["processingTime"]);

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

  function formatDuration(milliseconds: number): string {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes === 0) {
      return `${seconds}s`;
    }

    return `${minutes}m ${seconds}s`;
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-3 pt-5">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Components.Input
            placeholder="Filename or IP Address"
            value={props?.searchQuery}
            onChange={(e) => {
              props?.handleSearch?.(e);
              props?.setCurrentPage(1);
            }}
            className="pr-9"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        <div className="flex items-center gap-2">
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
          "mx-6 overflow-hidden rounded-xl border border-border",
          isCollapsed ? "w-[calc(100vw-11.9rem)]" : "w-[calc(100vw-22.5rem)]"
        )}
      >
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
            {props?.data?.length === 0 ? (
              <Components.TableRow>
                <Components.TableCell
                  colSpan={visibleColumns?.length + 1}
                  className="h-24 text-center text-muted-foreground"
                >
                  No results found.
                </Components.TableCell>
              </Components.TableRow>
            ) : (
              props?.data?.map((row) => (
                <Components.TableRow key={(row as { id: number }).id}>
                  {visibleColumns?.map((col) => (
                    <Components.TableCell key={col.key as string} className="h-12 text-sm">
                      {formattedDateKeys.has(col.key as string)
                        ? formatDate(row[col.key as keyof typeof row] as number)
                        : formattedDurationKeys.has(col.key as string)
                          ? formatDuration(row[col.key as keyof typeof row] as number)
                          : ((row[col.key as keyof typeof row] as React.ReactNode) ?? "-")}
                    </Components.TableCell>
                  ))}
                  {/* <Components.TableCell>
                    <CompletionBar value={row.completion} />
                  </Components.TableCell> */}
                </Components.TableRow>
              ))
            )}
          </Components.TableBody>
        </Components.Table>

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
