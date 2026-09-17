import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useCdcConnectorsMock,
  useCdcConnectorControllerMock,
  useCdcConnectorStatusMock,
  controllerRunMock,
  statusRefetchMock,
  refetchMock,
  useTableMock,
} = vi.hoisted(() => ({
  useCdcConnectorsMock: vi.fn(),
  useCdcConnectorControllerMock: vi.fn(),
  useCdcConnectorStatusMock: vi.fn(),
  controllerRunMock: vi.fn(),
  statusRefetchMock: vi.fn(),
  refetchMock: vi.fn(),
  useTableMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    search,
    to,
  }: {
    children?: ReactNode;
    search?: { connector?: string };
    to: string;
  }) => <a href={`${to}?connector=${encodeURIComponent(search?.connector ?? "")}`}>{children}</a>,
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
              {column.render ? column.render(row) : String(row[column.key] ?? "")}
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

vi.mock("./cdc-form.hooks", () => ({
  useCdcConnectors: useCdcConnectorsMock,
}));

vi.mock("./cdc-runtime.hooks", () => ({
  useCdcConnectorStatus: useCdcConnectorStatusMock,
  useCdcConnectorController: useCdcConnectorControllerMock,
}));

vi.mock("./cdc-source-modal", () => ({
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

vi.mock("./cdc-destination-modal", () => ({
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

import CDCConnectorPage from "./cdc-connector.page";

const connectorResponse = [
  {
    id: "source-one--sink-one--orders",
    source: { name: "source-one", type: "postgres" },
    destination: { name: "sink-one", type: "clickhouse" },
    topic: "orders",
    status: "running",
  },
  {
    id: "source-two--mirror-one--customers",
    source: { name: "source-two", type: "mysql" },
    destination: { name: "mirror-one", type: "kafka" },
    topic: "customers",
    status: "paused",
  },
];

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
    controllerRunMock.mockReset().mockResolvedValue(true);
    statusRefetchMock.mockReset().mockResolvedValue({});
    useCdcConnectorStatusMock.mockReset().mockReturnValue({
      data: undefined,
      isLoading: false,
      refetch: statusRefetchMock,
    });
    useCdcConnectorControllerMock.mockImplementation(
      ({ rawState }: { rawState: string }) => {
        const state = rawState.toLowerCase();
        return {
          policy: {
            pause: state === "running",
            resume: state === "paused",
            restart: state === "failed" || state === "unassigned",
            edit: true,
            delete: true,
          },
          run: controllerRunMock,
          isPending: false,
          pendingAction: undefined,
        };
      }
    );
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

  it("uses the shared status policy for row actions", async () => {
    render(<CDCConnectorPage />);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Connector actions for sink-one" }), {
      button: 0,
    });
    expect(screen.getByRole("menuitem", { name: "Pause" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Restart" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Pause" }));
    expect(controllerRunMock).toHaveBeenCalledWith("pause");

    fireEvent.pointerDown(
      screen.getByRole("button", { name: "Connector actions for mirror-one" }),
      { button: 0 }
    );
    expect(screen.getByRole("menuitem", { name: "Resume" })).toBeInTheDocument();
  });

  it("offers a manual retry when runtime status cannot be loaded", () => {
    useCdcConnectorStatusMock.mockReturnValue({
      data: undefined,
      error: new Error("CDC request failed."),
      isError: true,
      isLoading: false,
      refetch: statusRefetchMock,
    });
    render(<CDCConnectorPage />);

    fireEvent.click(screen.getByRole("button", { name: "View runtime status for sink-one" }));
    expect(screen.getByText("CDC request failed.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry runtime status" }));
    expect(statusRefetchMock).toHaveBeenCalledOnce();
  });

  it("distinguishes a connector request failure from an empty table", () => {
    useCdcConnectorsMock.mockReturnValue({
      data: undefined,
      error: new Error("CDC service unavailable"),
      isError: true,
      isFetching: false,
      refetch: refetchMock,
    });

    render(<CDCConnectorPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load CDC connectors.");
    expect(screen.queryByTestId("connector-table")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry loading connectors" }));
    expect(refetchMock).toHaveBeenCalledOnce();
  });

  it("keeps stale connector rows visible when a refresh fails", () => {
    useCdcConnectorsMock.mockReturnValue({
      data: connectorResponse,
      error: new Error("refresh failed"),
      isError: true,
      isFetching: false,
      refetch: refetchMock,
    });

    render(<CDCConnectorPage />);

    expect(screen.getByTestId("connector-table")).toBeInTheDocument();
    expect(screen.getByText("source-one")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to refresh CDC connectors. Showing the last available data."
    );
  });

  it("owns the source and destination detail links", () => {
    render(<CDCConnectorPage />);

    expect(screen.getByRole("link", { name: "source-one" })).toHaveAttribute(
      "href",
      "/cdc-connector/source?connector=source-one"
    );
    expect(screen.getByRole("link", { name: "sink-one" })).toHaveAttribute(
      "href",
      "/cdc-connector/destination?connector=sink-one"
    );
  });

  it("filters connector rows with the local search query", () => {
    useTableMock.mockReturnValue({
      ...createTableProps(),
      searchQuery: "customers",
    });

    render(<CDCConnectorPage />);

    expect(screen.getByText("source-two")).toBeInTheDocument();
    expect(screen.queryByText("source-one")).not.toBeInTheDocument();
  });

  it("sorts before applying local pagination", () => {
    useTableMock.mockReturnValue({
      ...createTableProps(),
      currentPage: 2,
      rowsPerPage: 1,
      sort: { key: "destinationConnectorName", dir: "asc" },
    });

    render(<CDCConnectorPage />);

    expect(screen.getByText("sink-one")).toBeInTheDocument();
    expect(screen.queryByText("mirror-one")).not.toBeInTheDocument();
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
