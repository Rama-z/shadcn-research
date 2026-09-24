import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Folder,
  Search,
} from "lucide-react";
import { useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { MetadataGroup, MetadataRow } from "../../domain/entities/metadata-catalog";
import { METADATA_GROUPS } from "../metadata.fixtures";

const DEFAULT_PAGE_SIZE = 15;
const PAGE_SIZE_OPTIONS = [5, 10, 15, 20];
const METADATA_COLLATOR = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

const isCoreGroup = (groupName: string) =>
  groupName.replace(/^PM\s+/i, "").toUpperCase() === "CORE";

const getMetadataDimension = (group: MetadataGroup, row: MetadataRow) =>
  isCoreGroup(group.name) ? (row.neType ?? "-") : row.technology;

type MetadataSortKey = "metric" | "technology";
type MetadataSortDirection = "ascending" | "descending";

function MetadataSortHeader({
  activeKey,
  direction,
  label,
  onSort,
  sortKey,
}: {
  activeKey?: MetadataSortKey;
  direction?: MetadataSortDirection;
  label: string;
  onSort: (key: MetadataSortKey) => void;
  sortKey: MetadataSortKey;
}) {
  const isActive = activeKey === sortKey;
  const nextDirection = isActive && direction === "ascending" ? "descending" : "ascending";
  const SortIcon = !isActive ? ArrowUpDown : direction === "ascending" ? ArrowUp : ArrowDown;

  return (
    <TableHead aria-sort={isActive ? direction : "none"} className="h-12 px-4 text-sm font-medium">
      <button
        aria-label={`Sort ${label} ${nextDirection}`}
        className="group/sort hover:bg-muted focus-visible:ring-ring/50 -ml-2 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2 transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
        onClick={() => onSort(sortKey)}
        type="button"
      >
        <span>{label}</span>
        <SortIcon
          aria-hidden="true"
          className={cn(
            "h-3.5 w-3.5 transition-colors motion-reduce:transition-none",
            isActive ? "text-foreground" : "text-muted-foreground group-hover/sort:text-foreground"
          )}
        />
      </button>
    </TableHead>
  );
}

function MetadataPagination({
  groupName,
  page,
  pageCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  groupName: string;
  page: number;
  pageCount: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextPageSize: number) => void;
}) {
  return (
    <div className="border-border flex h-[68px] items-center justify-between border-t px-4">
      <div className="flex items-center gap-2 text-sm">
        <span>Rows per page</span>
        <Select onValueChange={(value) => onPageSizeChange(Number(value))} value={String(pageSize)}>
          <SelectTrigger aria-label={`Rows per page for ${groupName}`} className="h-9 w-[70px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-general-background">
            {PAGE_SIZE_OPTIONS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-1">
        <Button
          aria-label={`Previous page for ${groupName}`}
          className="h-9 w-[34px]"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          size="icon-sm"
          variant="ghost"
        >
          <ChevronLeft aria-hidden="true" />
        </Button>

        <Button
          aria-current="page"
          aria-label={`Page ${page} of ${pageCount} for ${groupName}`}
          className="h-9 w-[34px]"
          size="icon-sm"
          variant="outline-solid"
        >
          {page}
        </Button>

        <Button
          aria-label={`Next page for ${groupName}`}
          className="h-9 w-[34px]"
          disabled={page === pageCount}
          onClick={() => onPageChange(page + 1)}
          size="icon-sm"
          variant="ghost"
        >
          <ChevronRight aria-hidden="true" />
        </Button>

        <span className="text-muted-foreground ml-2 min-w-16 text-center text-sm">
          Page {page} of {pageCount}
        </span>
      </div>
    </div>
  );
}

function MetadataRowNavigation({
  row,
  onOpen,
}: {
  row: MetadataRow;
  onOpen?: (row: MetadataRow) => void;
}) {
  return (
    <div className="flex items-center justify-end">
      <Button
        aria-label={`Open ${row.metric}`}
        className="text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={(event) => {
          event.stopPropagation();
          onOpen?.(row);
        }}
        size="icon-xs"
        title={`Open ${row.metric}`}
        variant="ghost"
      >
        <ChevronRight
          aria-hidden="true"
          className="transition-transform duration-200 group-focus-within:translate-x-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Button>
    </div>
  );
}

function MetadataTable({
  group,
  onRowOpen,
}: {
  group: MetadataGroup;
  onRowOpen?: (row: MetadataRow) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sort, setSort] = useState<{
    key: MetadataSortKey;
    direction: MetadataSortDirection;
  }>({ key: "metric", direction: "ascending" });
  const sortedRows = useMemo(() => {
    if (!sort) {
      return group.rows;
    }

    const directionMultiplier = sort.direction === "ascending" ? 1 : -1;

    return [...group.rows].sort((left, right) => {
      const primaryComparison = METADATA_COLLATOR.compare(
        sort.key === "metric" ? left.vendor : getMetadataDimension(group, left),
        sort.key === "metric" ? right.vendor : getMetadataDimension(group, right)
      );

      if (primaryComparison !== 0) {
        return primaryComparison * directionMultiplier;
      }

      return METADATA_COLLATOR.compare(left.metric, right.metric) * directionMultiplier;
    });
  }, [group, sort]);
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const firstRowIndex = (currentPage - 1) * pageSize;
  const rows = sortedRows.slice(firstRowIndex, firstRowIndex + pageSize);

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  };

  const handleSort = (key: MetadataSortKey) => {
    setSort((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "ascending" ? "descending" : "ascending",
    }));
    setPage(1);
  };

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: MetadataRow) => {
    if (!onRowOpen || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }

    event.preventDefault();
    onRowOpen(row);
  };

  return (
    <div className="bg-card" data-testid={`metadata-table-${group.id}`}>
      <Table className="table-fixed">
        <colgroup>
          <col style={{ width: "calc((100% - 68px) / 2)" }} />
          <col style={{ width: "calc((100% - 68px) / 2)" }} />
          <col className="w-[68px]" />
        </colgroup>
        <TableHeader>
          <TableRow className="h-12 hover:bg-transparent">
            <MetadataSortHeader
              activeKey={sort?.key}
              direction={sort?.direction}
              label="Vendor"
              onSort={handleSort}
              sortKey="metric"
            />
            <MetadataSortHeader
              activeKey={sort?.key}
              direction={sort?.direction}
              label={isCoreGroup(group.name) ? "NE Type" : "Technology"}
              onSort={handleSort}
              sortKey="technology"
            />
            <TableHead className="h-12 w-[68px] px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              aria-label={`Open ${row.metric}`}
              className={cn(
                "h-[60px]",
                onRowOpen
                  ? "group hover:bg-muted/40 focus-visible:bg-muted/40 active:bg-muted/60 relative cursor-pointer transition-[background-color,box-shadow] duration-200 ease-out hover:z-10 hover:shadow-sm focus-visible:z-10 focus-visible:shadow-sm focus-visible:outline-none active:shadow-inner motion-reduce:transition-none"
                  : "hover:bg-transparent"
              )}
              data-testid={`metadata-row-${row.id}`}
              key={row.id}
              onClick={() => onRowOpen?.(row)}
              onKeyDown={(event) => handleRowKeyDown(event, row)}
              role={onRowOpen ? "link" : undefined}
              tabIndex={onRowOpen ? 0 : undefined}
            >
              <TableCell className="h-[60px] px-4 py-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-foreground text-sm leading-5 font-medium">
                    {row.vendor}
                  </span>
                  <span className="text-muted-foreground text-xs leading-4">
                    {row.references?.length ?? 0} Metadata
                  </span>
                </div>
              </TableCell>
              <TableCell className="h-[60px] px-4 py-2 text-sm">
                {getMetadataDimension(group, row)}
              </TableCell>
              <TableCell className="h-[60px] w-[68px] px-2 py-2">
                <MetadataRowNavigation onOpen={onRowOpen} row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <MetadataPagination
        groupName={group.name}
        onPageChange={setPage}
        onPageSizeChange={handlePageSizeChange}
        page={currentPage}
        pageCount={pageCount}
        pageSize={pageSize}
      />
    </div>
  );
}

function MetadataGroupRow({
  group,
  isExpanded,
  onRowOpen,
  onToggle,
}: {
  group: MetadataGroup;
  isExpanded: boolean;
  onRowOpen?: (row: MetadataRow) => void;
  onToggle: () => void;
}) {
  const contentId = `${group.id}-categories`;

  return (
    <div className="last:border-b-0">
      <button
        aria-label={`${group.name} ${group.categories.length} Categories`}
        aria-controls={contentId}
        aria-expanded={isExpanded}
        className="hover:bg-muted/40 focus-visible:bg-muted/40 flex min-h-[60px] w-full cursor-pointer items-center gap-3 px-5 text-left transition-colors focus-visible:outline-none"
        onClick={onToggle}
        type="button"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "text-general-primary h-4 w-4 shrink-0 transition-transform duration-200",
            isExpanded && "rotate-90"
          )}
        />
        <span className="text-foreground text-sm font-semibold">{group.name}</span>
        <span className="bg-general-secondary text-general-primary inline-flex h-5 items-center rounded-md px-2 text-xs font-semibold">
          {group.categories.length} Categories
        </span>
      </button>

      <div className={cn(!isExpanded && "hidden")} id={contentId}>
        {isExpanded && <MetadataTable group={group} onRowOpen={onRowOpen} />}
      </div>
    </div>
  );
}

function MetadataEmptyState() {
  return (
    <div
      className="flex min-h-[640px] flex-col items-center justify-center px-6 text-center lg:min-h-[calc(100vh-260px)]"
      data-testid="metadata-empty-state"
    >
      <div className="bg-muted mb-5 flex h-12 w-12 items-center justify-center rounded-lg">
        <Folder aria-hidden="true" className="text-general-foreground h-6 w-6" />
      </div>
      <p className="text-general-foreground text-base font-semibold">It's a bit empty here</p>
      <p className="text-muted-foreground mt-2 max-w-[360px] text-sm leading-6">
        There's currently no data associated with this workspace.
      </p>
    </div>
  );
}

function MetadataLoadingState() {
  return (
    <div
      aria-live="polite"
      className="text-muted-foreground flex min-h-[640px] items-center justify-center px-6 text-sm lg:min-h-[calc(100vh-260px)]"
      data-testid="metadata-loading-state"
    >
      Loading metadata...
    </div>
  );
}

function ExpandableMetadataSearch({
  hasNoResults,
  onChange,
  value,
}: {
  hasNoResults: boolean;
  onChange: (value: string) => void;
  value: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const isExpanded = isHovered || isFocusedWithin || isPinnedOpen;

  const openAndPin = () => {
    setIsPinnedOpen(true);
    inputRef.current?.focus();
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    setIsFocusedWithin(false);
    setIsPinnedOpen(false);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") {
      return;
    }

    setIsHovered(false);
    setIsFocusedWithin(false);
    setIsPinnedOpen(false);
    event.currentTarget.blur();
  };

  return (
    <div
      className={cn(
        "relative ml-auto h-9 max-w-full shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        isExpanded ? "w-[320px]" : "w-9"
      )}
      data-testid="metadata-expandable-search"
      onBlurCapture={handleBlur}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Button
        aria-hidden={isExpanded}
        aria-label={
          value.trim() ? `Open metadata search, current query: ${value}` : "Open metadata search"
        }
        className={cn(
          "absolute top-0 right-0 z-10 h-9 w-9 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
          isExpanded && "pointer-events-none scale-95 opacity-0"
        )}
        onClick={openAndPin}
        size="icon-sm"
        tabIndex={isExpanded ? -1 : 0}
        type="button"
        variant="outline-solid"
      >
        <Search aria-hidden="true" />
      </Button>

      <Input
        aria-hidden={!isExpanded}
        aria-invalid={hasNoResults}
        aria-label="Search metadata"
        className={cn(
          "h-9 w-full pr-9 text-sm shadow-2xs transition-[opacity,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          isExpanded ? "opacity-100" : "pointer-events-none opacity-0",
          hasNoResults &&
            "border-general-destructive focus-visible:border-general-destructive focus-visible:ring-general-destructive/20"
        )}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => {
          setIsFocusedWithin(true);
          setIsPinnedOpen(true);
        }}
        onKeyDown={handleInputKeyDown}
        placeholder="Search by vendor, technology or NE type..."
        ref={inputRef}
        tabIndex={isExpanded ? 0 : -1}
        value={value}
      />
      <Search
        aria-hidden="true"
        className={cn(
          "text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 transition-opacity duration-200 motion-reduce:transition-none",
          isExpanded ? "opacity-100 delay-75" : "opacity-0"
        )}
      />
    </div>
  );
}

export function MetadataContent({
  onRowOpen,
  groups,
  isLoading = false,
  onSearchChange,
  searchQuery: controlledSearchQuery,
}: {
  onRowOpen?: (row: MetadataRow) => void;
  groups?: readonly MetadataGroup[];
  isLoading?: boolean;
  onSearchChange?: (value: string) => void;
  searchQuery?: string;
} = {}) {
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const metadataGroups = groups ?? METADATA_GROUPS;
  const searchQuery = controlledSearchQuery ?? internalSearchQuery;
  const handleSearchChange = onSearchChange ?? setInternalSearchQuery;

  const visibleGroups = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    if (!query) {
      return metadataGroups;
    }

    return metadataGroups.flatMap((group) => {
      if (group.name.toLocaleLowerCase().includes(query)) {
        return [group];
      }

      const matchingCategories = group.categories.filter((category) =>
        category.name.toLocaleLowerCase().includes(query)
      );
      const matchingRows = group.rows.filter((row) =>
        [row.vendor, row.metric, row.identifier, row.technology, row.neType ?? ""].some((value) =>
          value.toLocaleLowerCase().includes(query)
        )
      );

      if (matchingCategories.length === 0 && matchingRows.length === 0) {
        return [];
      }

      return [
        {
          ...group,
          categories: matchingCategories.length > 0 ? matchingCategories : group.categories,
          rows: matchingRows.length > 0 ? matchingRows : group.rows,
        },
      ];
    });
  }, [metadataGroups, searchQuery]);

  const hasNoSearchResults =
    !isLoading && searchQuery.trim().length > 0 && visibleGroups.length === 0;

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);

      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }

      return next;
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <h1
          className="text-general-foreground text-xl font-semibold tracking-[-0.01em]"
          id="metadata-page-title"
        >
          Metadata
        </h1>

        <ExpandableMetadataSearch
          hasNoResults={hasNoSearchResults}
          onChange={handleSearchChange}
          value={searchQuery}
        />
      </div>

      <div className="border-border bg-card overflow-hidden rounded-xl border">
        {isLoading ? (
          <MetadataLoadingState />
        ) : visibleGroups.length > 0 ? (
          visibleGroups.map((group) => (
            <div className="border-border border-b last:border-b-0" key={group.id}>
              <MetadataGroupRow
                group={group}
                isExpanded={expandedGroups.has(group.id)}
                onRowOpen={onRowOpen}
                onToggle={() => toggleGroup(group.id)}
              />
            </div>
          ))
        ) : (
          <MetadataEmptyState />
        )}
      </div>
    </>
  );
}
