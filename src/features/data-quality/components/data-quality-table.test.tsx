import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useDataQualityHooksMock, dataQualityState } = vi.hoisted(() => {
  const dataQualityState = {
    tabs: [
      { key: "completeness", label: "Completeness" },
      { key: "timeliness", label: "Timeliness" },
      { key: "validity", label: "Validity" },
    ],
    fullData: [{ id: 1, region: "JAWA", value: 98 }],
    activeTab: "completeness",
    dateRange: { from: 100, to: 200 },
    tableProps: {
      searchQuery: "",
      handleSearch: vi.fn(),
      sort: { key: "", dir: null },
      currentPage: 1,
      rowsPerPage: 10,
      draft: { region: [] },
      tempDraft: { region: [] },
      resetSearchAndSort: vi.fn(),
      resetTableState: vi.fn(),
    },
    setActiveTab: vi.fn(),
    setDateRange: vi.fn(),
    dataQualityData: {
      data: { content: [{ id: 1 }], totalPages: 1, totalElements: 1 },
    },
    isFetchingDataQuality: false,
    refetchDataQuality: vi.fn(),
    region: ["JAWA", "SUMATERA"],
  };

  return {
    useDataQualityHooksMock: vi.fn(() => dataQualityState),
    dataQualityState,
  };
});

vi.mock("../data-quality.hooks", () => ({
  useDataQualityHooks: useDataQualityHooksMock,
}));

vi.mock("@/components", () => ({
  EstablishedTable: ({
    data,
    columns,
    onRefresh,
    isLoading,
    totalData,
  }: {
    data: unknown[];
    columns: Array<{ key?: string }>;
    onRefresh?: () => void;
    isLoading?: boolean;
    totalData?: number;
  }) => (
    <section data-testid="data-quality-grid">
      <span data-testid="table-columns">{columns.map((column) => column.key).join(",")}</span>
      <span data-testid="table-row-count">{data.length}</span>
      <span data-testid="table-total">{totalData}</span>
      <span data-testid="table-loading">{String(Boolean(isLoading))}</span>
      <button type="button" onClick={onRefresh}>
        Refresh data quality
      </button>
    </section>
  ),
}));

vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: ({ onChange }: { onChange: (range: { from: Date; to: Date }) => void }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          from: new Date(2026, 0, 1),
          to: new Date(2026, 0, 2),
        })
      }
    >
      Change date range
    </button>
  ),
}));

vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children?: ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));

import { DataQualityTable } from "./data-quality-table";

describe("DataQualityTable", () => {
  beforeEach(() => {
    dataQualityState.activeTab = "completeness";
    dataQualityState.fullData = [{ id: 1, region: "JAWA", value: 98 }];
    dataQualityState.isFetchingDataQuality = false;
    dataQualityState.tableProps.resetSearchAndSort.mockReset();
    dataQualityState.setActiveTab.mockReset();
    dataQualityState.setDateRange.mockReset();
    dataQualityState.refetchDataQuality.mockReset();
    useDataQualityHooksMock.mockClear();
    useDataQualityHooksMock.mockReturnValue(dataQualityState);
  });

  it("renders completeness data and refreshes through the hook", () => {
    render(<DataQualityTable />);

    expect(screen.getByRole("heading", { name: "Data Quality" })).toBeInTheDocument();
    expect(screen.getByTestId("table-row-count")).toHaveTextContent("1");
    expect(screen.getByTestId("table-total")).toHaveTextContent("1");
    expect(screen.getByTestId("table-loading")).toHaveTextContent("false");

    fireEvent.click(screen.getByRole("button", { name: "Refresh data quality" }));
    expect(dataQualityState.refetchDataQuality).toHaveBeenCalledOnce();
  });

  it("changes tabs and resets search/sort state", () => {
    render(<DataQualityTable />);

    fireEvent.click(screen.getByRole("button", { name: /Timeliness/ }));

    expect(dataQualityState.tableProps.resetSearchAndSort).toHaveBeenCalledOnce();
    expect(dataQualityState.setActiveTab).toHaveBeenCalledWith("timeliness");
  });

  it("updates the selected date range and renders the validity branch", () => {
    const view = render(<DataQualityTable />);

    fireEvent.click(screen.getByRole("button", { name: "Change date range" }));
    expect(dataQualityState.setDateRange).toHaveBeenCalledWith({
      from: new Date(2026, 0, 1).getTime(),
      to: new Date(2026, 0, 2).getTime(),
    });

    dataQualityState.activeTab = "validity";
    dataQualityState.fullData = [{ id: 2, region: "JAWA", value: 100 }];
    view.rerender(<DataQualityTable />);

    expect(screen.getByTestId("table-row-count")).toHaveTextContent("1");
    expect(screen.getByTestId("table-columns")).not.toHaveTextContent("completeness");
  });

  it("passes loading state to the table while data is being fetched", () => {
    dataQualityState.isFetchingDataQuality = true;

    render(<DataQualityTable />);

    expect(screen.getByTestId("table-loading")).toHaveTextContent("true");
  });
});
