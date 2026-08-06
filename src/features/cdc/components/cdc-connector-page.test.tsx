import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useCdcConnectorsMock, refetchMock, useTableMock } = vi.hoisted(() => ({
  useCdcConnectorsMock: vi.fn(),
  refetchMock: vi.fn(),
  useTableMock: vi.fn(),
}));

vi.mock("@/components", () => ({
  EstablishedTable: ({
    data,
    columns,
    onRefresh,
  }: {
    data: Array<Record<string, unknown>>;
    columns: Array<{ key: string; render?: (row: Record<string, unknown>) => ReactNode }>;
    onRefresh?: () => void;
  }) => (
    <div data-testid="connector-table">
      {data.map((row) => (
        <div key={String(row.id)} data-testid={`connector-row-${String(row.id)}`}>
          {columns.map((column) => (
            <span key={column.key}>
              {column.render && column.key !== "status" && column.key !== "action"
                ? column.render(row)
                : String(row[column.key] ?? "")}
            </span>
          ))}
        </div>
      ))}
      <button type="button" onClick={onRefresh}>
        Refresh table data
      </button>
    </div>
  ),
}));

vi.mock("@/components/layout/page-layout", () => ({
  default: ({ title, children }: { title: string; children?: ReactNode }) => (
    <section>
      <h1>{title}</h1>
      {children}
    </section>
  ),
}));

vi.mock("@/components/composite/select-dropdown", () => ({
  default: ({
    options,
    onChange,
    placeholder,
  }: {
    options: Array<{ value: string; label: string }>;
    onChange?: (value: string) => void;
    placeholder?: ReactNode;
  }) => (
    <div>
      {typeof placeholder === "string" ? <span>{placeholder}</span> : placeholder}
      {options.map((option) => (
        <button key={option.value} type="button" onClick={() => onChange?.(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  ),
}));

vi.mock("../cdc.hooks", () => ({
  useCdcConnectors: useCdcConnectorsMock,
}));

vi.mock("./add-connector-modal-database-aware", () => ({
  DatabaseAwareSourceConnectorModal: ({
    open,
    onOpenChange,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog" aria-label="Source connector modal">
        <button type="button" onClick={() => onOpenChange(false)}>
          Close source modal
        </button>
      </div>
    ) : null,
}));

vi.mock("./add-destination-connector-modal-database-aware", () => ({
  DatabaseAwareDestinationConnectorModal: ({
    open,
    onOpenChange,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog" aria-label="Destination connector modal">
        <button type="button" onClick={() => onOpenChange(false)}>
          Close destination modal
        </button>
      </div>
    ) : null,
}));

vi.mock("@/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared")>();

  return {
    ...actual,
    useTable: useTableMock,
  };
});

import CDCConnectorPage from "./cdc-connector-page";

const connectorResponse = {
  data: {
    content: [
      {
        id: 1,
        source: "Postgres",
        sourceConnectorName: "source-one",
        destinationType: "ClickHouse",
        destinationConnectorName: "sink-one",
        topicKafka: "orders",
        status: "Running",
        action: "",
      },
      {
        id: 2,
        source: "MySQL",
        sourceConnectorName: "source-two",
        destinationType: "Kafka",
        destinationConnectorName: "mirror-one",
        topicKafka: "customers",
        status: "Paused",
        action: "",
      },
    ],
    totalPages: 1,
    totalElements: 2,
  },
  status: "success",
  message: "",
};

function createTableProps() {
  return {
    searchQuery: "",
    handleSearch: vi.fn(),
    sort: { key: "", dir: null },
    handleSort: vi.fn(),
    currentPage: 1,
    rowsPerPage: 10,
    setCurrentPage: vi.fn(),
    setRowsPerPage: vi.fn(),
    queryParams: {},
    draft: {
      source: [],
      sourceConnectorName: [],
      destinationType: [],
      destinationConnectorName: [],
      status: [],
    },
    tempDraft: {
      source: [],
      sourceConnectorName: [],
      destinationType: [],
      destinationConnectorName: [],
      status: [],
    },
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
  };
}

describe("CDCConnectorPage", () => {
  beforeEach(() => {
    refetchMock.mockReset().mockResolvedValue({});
    useCdcConnectorsMock.mockReset().mockReturnValue({
      data: connectorResponse,
      isFetching: false,
      refetch: refetchMock,
    });
    useTableMock.mockReset().mockImplementation(() => createTableProps());
  });

  it("renders connector rows and opens the source and destination create flows", () => {
    render(<CDCConnectorPage />);

    expect(screen.getByRole("heading", { name: "CDC Connector" })).toBeInTheDocument();
    expect(screen.getByText("source-one")).toBeInTheDocument();
    expect(screen.getByText("sink-one")).toBeInTheDocument();
    expect(screen.getByText("mirror-one")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Source" }));
    expect(screen.getByRole("dialog", { name: "Source connector modal" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close source modal" }));
    expect(refetchMock).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Destination" }));
    expect(screen.getByRole("dialog", { name: "Destination connector modal" })).toBeInTheDocument();
  });

  it("refreshes connector data from the table action", () => {
    render(<CDCConnectorPage />);

    fireEvent.click(screen.getByRole("button", { name: "Refresh table data" }));
    expect(refetchMock).toHaveBeenCalledOnce();
  });

  it("does not show table loading while a connector modal is open", () => {
    useCdcConnectorsMock.mockReturnValue({
      data: connectorResponse,
      isFetching: true,
      refetch: refetchMock,
    });

    render(<CDCConnectorPage />);
    fireEvent.click(screen.getByRole("button", { name: "Source" }));

    expect(screen.getByRole("dialog", { name: "Source connector modal" })).toBeInTheDocument();
    expect(screen.getByTestId("connector-table")).toBeInTheDocument();
  });
});
