import { act, renderHook } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { describe, expect, it } from "vitest";

import type { TFilterOptions } from "@/shared/types/filterTypes";
import useTable from "./use-table";

const filterOptions: TFilterOptions = {
  status: {
    label: "Status",
    options: ["Active", "Inactive"],
    optionsValue: ["ACTIVE", "INACTIVE"],
    variant: "checkbox",
  },
  region: {
    label: "Region",
    options: ["Jawa", "Bali"],
    variant: "radio",
  },
};

const emptyFilter = { status: [], region: [] };

describe("useTable", () => {
  it("builds search, sort, pagination, date, and mapped filter parameters", () => {
    const { result } = renderHook(() =>
      useTable({
        emptyFilter,
        filterOptions,
        dateRange: { from: 100, to: 200 },
      })
    );

    expect(result.current.queryParams).toEqual({
      page: 0,
      size: 10,
      smartSearch: "",
      sortDir: "",
      sortBy: "",
      minTimestamp: 100,
      maxTimestamp: 200,
    });

    act(() => {
      result.current.handleSearch({
        target: { value: "orders" },
      } as ChangeEvent<HTMLInputElement>);
      result.current.setRowsPerPage(25);
      result.current.handleSort("createdAt");
    });

    act(() => {
      result.current.setCurrentPage(3);
      result.current.toggleValue("status", "Active");
      result.current.toggleValue("region", "Jawa");
    });

    act(() => {
      result.current.handleApply();
    });

    expect(result.current.queryParams).toEqual({
      page: 2,
      size: 25,
      smartSearch: "orders",
      sortDir: "ASC",
      sortBy: "createdAt",
      minTimestamp: 100,
      maxTimestamp: 200,
      status: "ACTIVE",
      region: "Jawa",
    });
  });

  it("cycles sort direction, applies radio filters, and resets working filters", () => {
    const { result } = renderHook(() => useTable({ emptyFilter, filterOptions }));

    act(() => {
      result.current.handleSort("name");
    });
    expect(result.current.sort).toEqual({ key: "name", dir: "asc" });

    act(() => {
      result.current.handleSort("name");
    });
    expect(result.current.sort).toEqual({ key: "name", dir: "desc" });

    act(() => {
      result.current.handleSort("name");
    });
    expect(result.current.sort).toEqual({ key: "", dir: null });

    act(() => {
      result.current.handleOpenChange(true);
      result.current.toggleValue("region", "Jawa");
      result.current.toggleValue("region", "Bali");
    });
    expect(result.current.tempDraft.region).toEqual(["Bali"]);

    act(() => {
      result.current.handleReset();
    });
    expect(result.current.tempDraft).toEqual(emptyFilter);
    expect(result.current.draft).toEqual(emptyFilter);
  });

  it("removes partial filters and resets table state", () => {
    const { result } = renderHook(() => useTable({ emptyFilter, filterOptions }));

    act(() => {
      result.current.toggleValue("status", "Active");
      result.current.handleApply();
      result.current.setTableOptionsOpen(true);
      result.current.setFilterSheetOpen(true);
      result.current.setCurrentPage(4);
      result.current.setRowsPerPage(50);
      result.current.removePartialFilter("status");
    });
    expect(result.current.draft.status).toEqual([]);
    expect(result.current.tempDraft.status).toEqual([]);

    act(() => {
      result.current.handleSearch({ target: { value: "query" } } as ChangeEvent<HTMLInputElement>);
      result.current.handleSort("name");
      result.current.resetTableState();
    });
    expect(result.current.searchQuery).toBe("");
    expect(result.current.currentPage).toBe(1);
    expect(result.current.rowsPerPage).toBe(10);
    expect(result.current.sort).toEqual({ key: "", dir: null });
    expect(result.current.filterSheetOpen).toBe(false);
    expect(result.current.tableOptionsOpen).toBe(false);
  });

  it("synchronizes filters when the parent supplies a new empty filter", () => {
    const { result, rerender } = renderHook(
      ({ filter }) => useTable({ emptyFilter: filter, filterOptions }),
      { initialProps: { filter: emptyFilter } }
    );

    act(() => {
      result.current.toggleValue("status", "Active");
      result.current.handleApply();
    });

    const nextEmptyFilter = { status: [], region: [] };
    rerender({ filter: nextEmptyFilter });

    expect(result.current.draft).toEqual(nextEmptyFilter);
    expect(result.current.tempDraft).toEqual(nextEmptyFilter);
  });
});
