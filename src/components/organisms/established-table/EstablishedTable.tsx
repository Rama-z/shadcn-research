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
  const {
    sort,
    // filters,
    pagedData,
    handleSort,
    draft,
    // setDraft,
    // setFilters,
    totalPages,
    isCollapsed,
    rowsPerPage,
    currentPage,
    searchQuery,
    setSearchQuery,
    setRowsPerPage,
    setCurrentPage,
    getPageNumbers,
    filterSheetOpen,
    tableOptionsOpen,
    setFilterSheetOpen,
    setTableOptionsOpen,
    removePartialFilter,
    handleApply,
    handleOpenChange,
    handleReset,
    filterKeys,
    toggleValue,
  } = useEstablishedTable({
    ...props,
  });

  // Column visibility state — starts with all columns from props
  const [visibleColumns, setVisibleColumns] = useState<TTableColumn<D>[]>(props.columns);

  useEffect(() => {
    setVisibleColumns(props.columns);
    handleReset();
  }, [props.columns]);

  const activeFilters = Object.entries(draft as TFilters<TFilterOptions>).filter(
    ([_, value]) => value.length > 0
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-3 pt-5">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Components.Input
            placeholder="IP Address or Total Files..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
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
            onClick={() => setFilterSheetOpen(true)}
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
                  removePartialFilter(key as TFilterKey);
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
                    currentSort={sort}
                    onSort={handleSort}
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
            {pagedData?.length === 0 ? (
              <Components.TableRow>
                <Components.TableCell
                  colSpan={visibleColumns?.length + 1}
                  className="h-24 text-center text-muted-foreground"
                >
                  No results found.
                </Components.TableCell>
              </Components.TableRow>
            ) : (
              pagedData?.map((row) => (
                <Components.TableRow key={row.id}>
                  {visibleColumns?.map((col) => (
                    <Components.TableCell key={col.key as string} className="h-12 text-sm">
                      {row[col.key as keyof typeof row] ?? "-"}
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
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          setCurrentPage={setCurrentPage}
          currentPage={currentPage}
          getPageNumbers={getPageNumbers}
          totalPages={totalPages}
          pagedData={pagedData}
        />
      </div>

      {/* ── Filter Sheet ────────────────────────────────────── */}
      <FilterSheet
        handleApply={handleApply}
        handleOpenChange={handleOpenChange}
        handleReset={handleReset}
        filterKeys={filterKeys}
        draft={draft as TFilters<TFilterOptions>}
        toggleValue={toggleValue}
        open={filterSheetOpen}
        // onOpenChange={setFilterSheetOpen}
        filters={draft as TFilters<TFilterOptions>}
        // onApply={setDraft}
        emptyFilter={props.emptyFilter}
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
