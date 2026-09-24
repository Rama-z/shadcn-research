import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSidebarStore } from "@/store/sidebar-store";
import type { TTableColumn } from "@/shared";

import { EstablishedTable } from "./established-table";

type Row = {
  id: number;
  name: string;
  filename: string;
  completion: number;
  status: string;
  duration: number;
  timestamp: number;
  sourceConnectorName: string;
  blank: string;
};

const columns: TTableColumn<Row>[] = [
  { key: "name", label: "Name", sortable: true },
  {
    key: "filename",
    label: "Filename",
    className: "w-[220px] max-w-[220px]",
    cellVariant: "truncatedText" as const,
  },
  { key: "completion", label: "Completion", cellVariant: "completionBar" as const },
  { key: "status", label: "Status", cellVariant: "connectorStatus" as const },
  { key: "duration", label: "Duration", format: "duration" as const },
  { key: "timestamp", label: "Timestamp", format: "date-utc" as const },
  {
    key: "sourceConnectorName",
    label: "Source",
  },
  { key: "blank", label: "Blank", render: () => <span>Custom cell</span> },
];

const row: Row = {
  id: 1,
  name: "Connector A",
  filename: "daily-network-quality-report-2026-01-02-region-jawa.csv",
  completion: 84,
  status: "running",
  duration: 125000,
  timestamp: Date.UTC(2026, 0, 2, 3, 4, 5),
  sourceConnectorName: "Source A",
  blank: "",
};

function createProps(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    columns,
    emptyFilter: { region: [] },
    filterOptions: {
      region: { label: "Region", options: ["JAWA", "SUMATERA"] },
    },
    data: [row],
    handleSort: vi.fn(),
    sort: { key: "", dir: null },
    searchQuery: "",
    handleSearch: vi.fn(),
    currentPage: 1,
    rowsPerPage: 10,
    setCurrentPage: vi.fn(),
    setRowsPerPage: vi.fn(),
    totalPages: 2,
    totalData: 11,
    draft: { region: ["JAWA"] },
    tempDraft: { region: [] },
    filterSheetOpen: false,
    tableOptionsOpen: false,
    toggleValue: vi.fn(),
    removePartialFilter: vi.fn(),
    handleReset: vi.fn(),
    handleApply: vi.fn(),
    resetTableState: vi.fn(),
    filterKeys: ["region"],
    setDraft: vi.fn(),
    setFilterSheetOpen: vi.fn(),
    setTableOptionsOpen: vi.fn(),
    handleOpenChange: vi.fn(),
    onRefresh: vi.fn(),
    isRefreshing: false,
    showTableOptions: true,
    ...overrides,
  };
}

afterEach(() => {
  useSidebarStore.setState({ isCollapsed: false });
});

describe("EstablishedTable", () => {
  it("renders data variants and delegates table actions", () => {
    const props = createProps();
    render(<EstablishedTable {...props} />);

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByText("Connector A")).toBeInTheDocument();
    expect(screen.getByText("84%")).toBeInTheDocument();
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText("2m 5s")).toBeInTheDocument();
    expect(screen.getByText("Source A")).toBeInTheDocument();
    expect(screen.getByText("Custom cell")).toBeInTheDocument();
    expect(document.body.textContent).toMatch(/region:\s+JAWA/);
    expect(props.handleReset).toHaveBeenCalledOnce();

    fireEvent.change(screen.getByPlaceholderText("Type your keyword here"), {
      target: { value: "connector" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Refresh table data" }));
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(props.handleSearch).toHaveBeenCalled();
    expect(props.onRefresh).toHaveBeenCalledOnce();
    expect(props.handleOpenChange).toHaveBeenCalledWith(true);
    expect(props.setCurrentPage).toHaveBeenCalledWith(2);
  });

  it("renders a placeholder for nullish formatted values", () => {
    const props = createProps({
      data: [{ ...row, completion: null, duration: null, timestamp: null }],
    });
    render(<EstablishedTable {...props} />);

    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText("0s")).not.toBeInTheDocument();
    expect(screen.queryByText(/1970/)).not.toBeInTheDocument();
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3);
  });

  it("truncates long text and shows its full value in a tooltip", async () => {
    const props = createProps();
    render(<EstablishedTable {...props} />);

    const filename = screen.getByText(row.filename);
    expect(filename).toHaveClass("truncate", "w-[220px]");

    fireEvent.focus(filename);

    expect(await screen.findByRole("tooltip")).toHaveClass("bg-general-background");
    expect(screen.getByRole("tooltip")).toHaveTextContent(row.filename);
  });

  it("opens table options and applies column visibility", () => {
    const props = createProps();
    render(<EstablishedTable {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Table Options" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Configure Column");
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(screen.queryByRole("columnheader", { name: "Name" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Completion" })).toBeInTheDocument();
  });

  it("renders loading and empty search states", () => {
    const props = createProps({ data: [], isLoading: true });
    const view = render(<EstablishedTable {...props} />);
    expect(screen.getByText("Loading data...")).toBeInTheDocument();

    view.rerender(
      <EstablishedTable {...createProps({ data: [], searchQuery: "missing", isLoading: false })} />
    );
    expect(screen.getByText("We couldn't find a match")).toBeInTheDocument();

    view.rerender(<EstablishedTable {...createProps({ data: [], isLoading: false })} />);
    expect(screen.getByText("It's a bit empty here")).toBeInTheDocument();
  });
});
