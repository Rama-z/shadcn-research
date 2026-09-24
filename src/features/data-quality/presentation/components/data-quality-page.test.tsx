import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DataQualityFailure } from "../../application/errors/data-quality.failure";

const { state, useDataQualityTableMock } = vi.hoisted(() => {
  const table = {
    searchQuery: "",
    handleSearch: vi.fn(),
    sort: { key: "", dir: null },
    handleSort: vi.fn(),
    currentPage: 1,
    rowsPerPage: 10,
    setCurrentPage: vi.fn(),
    setRowsPerPage: vi.fn(),
    draft: { region: [], vendor: [], category: [], neType: [], rule: [] },
    tempDraft: { region: [], vendor: [], category: [], neType: [], rule: [] },
    filterSheetOpen: false,
    tableOptionsOpen: false,
    toggleValue: vi.fn(),
    removePartialFilter: vi.fn(),
    handleReset: vi.fn(),
    handleApply: vi.fn(),
    resetTableState: vi.fn(),
    resetSearchAndSort: vi.fn(),
    filterKeys: [],
    setDraft: vi.fn(),
    setFilterSheetOpen: vi.fn(),
    setTableOptionsOpen: vi.fn(),
    handleOpenChange: vi.fn(),
    queryParams: {
      page: 0,
      size: 10,
      smartSearch: "",
      sortBy: "",
      sortDir: "",
    },
  };
  const state = {
    activeKind: "completeness",
    dateRange: { from: 100, to: 200 },
    filterOptions: {
      region: { label: "Region", options: ["JAWA"] },
    },
    listQuery: {
      data: {
        kind: "completeness",
        entries: [{ id: 1 }],
        totalPages: 1,
        totalEntries: 1,
      },
      error: null as Error | null,
      isFetching: false,
      refetch: vi.fn(),
    },
    regionsQuery: {
      data: ["JAWA"],
      error: null as Error | null,
      isFetching: false,
      refetch: vi.fn(),
    },
    selectKind: vi.fn(),
    setDateRange: vi.fn(),
    table,
  };

  return { state, useDataQualityTableMock: vi.fn(() => state) };
});

vi.mock("../use-data-quality-table", () => ({
  useDataQualityTable: useDataQualityTableMock,
}));

vi.mock("@/components", () => ({
  Button: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  EstablishedTable: ({
    columns,
    data,
    onRefresh,
    totalData,
  }: {
    columns: Array<{ key: string }>;
    data: unknown[];
    onRefresh?: () => void;
    totalData: number;
  }) => (
    <section data-testid="data-quality-grid">
      <span data-testid="columns">{columns.map((column) => column.key).join(",")}</span>
      <span data-testid="rows">{data.length}</span>
      <span data-testid="total">{totalData}</span>
      <button type="button" onClick={onRefresh}>
        Refresh data
      </button>
    </section>
  ),
}));

vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: ({ onChange }: { onChange: (range: { from: Date; to: Date }) => void }) => (
    <button
      type="button"
      onClick={() => onChange({ from: new Date(2026, 0, 1), to: new Date(2026, 0, 2) })}
    >
      Change range
    </button>
  ),
}));

vi.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));
vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children?: ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));

import DataQualityPage from "./data-quality-page";

describe("DataQualityPage", () => {
  beforeEach(() => {
    state.activeKind = "completeness";
    state.listQuery.data = {
      kind: "completeness",
      entries: [{ id: 1 }],
      totalPages: 1,
      totalEntries: 1,
    };
    state.listQuery.error = null;
    state.regionsQuery.error = null;
    state.selectKind.mockReset();
    state.setDateRange.mockReset();
    state.listQuery.refetch.mockReset();
    state.regionsQuery.refetch.mockReset();
  });

  it("renders data, selects another kind, changes range, and refreshes", () => {
    render(<DataQualityPage />);

    expect(screen.getByRole("heading", { name: "Data Quality" })).toBeInTheDocument();
    expect(screen.getByTestId("rows")).toHaveTextContent("1");
    expect(screen.getByTestId("total")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: /Timeliness/ }));
    expect(state.selectKind).toHaveBeenCalledWith("timeliness");

    fireEvent.click(screen.getByRole("button", { name: "Change range" }));
    expect(state.setDateRange).toHaveBeenCalledWith({
      from: new Date(2026, 0, 1).getTime(),
      to: new Date(2026, 0, 2).getTime(),
    });

    fireEvent.click(screen.getByRole("button", { name: "Refresh data" }));
    expect(state.listQuery.refetch).toHaveBeenCalledOnce();
  });

  it("does not render stale rows from a different record kind", () => {
    state.activeKind = "timeliness";

    render(<DataQualityPage />);

    expect(screen.getByTestId("rows")).toHaveTextContent("0");
    expect(screen.getByTestId("columns")).toHaveTextContent("processingTime");
  });

  it("shows contract and region errors with independent retry actions", () => {
    state.listQuery.error = new DataQualityFailure("contract", "invalid");
    state.regionsQuery.error = new DataQualityFailure("transient", "offline");

    render(<DataQualityPage />);

    expect(screen.getByText("Data Quality returned an invalid response.")).toBeInTheDocument();
    expect(
      screen.getByText("Region filter could not be loaded. The table remains available.")
    ).toBeInTheDocument();

    const retryButtons = screen.getAllByRole("button", { name: "Retry" });
    fireEvent.click(retryButtons[0]);
    fireEvent.click(retryButtons[1]);
    expect(state.listQuery.refetch).toHaveBeenCalledOnce();
    expect(state.regionsQuery.refetch).toHaveBeenCalledOnce();
  });
});
