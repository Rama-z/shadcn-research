import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useCdcConnectorDetailsMock,
  useNavigateMock,
  useSearchMock,
  pauseMutateAsyncMock,
  resumeMutateAsyncMock,
  restartMutateAsyncMock,
  deleteMutateAsyncMock,
  usePauseMutationMock,
  useResumeMutationMock,
  useRestartMutationMock,
  useDeleteMutationMock,
  refetchMock,
  fitViewMock,
  toastErrorMock,
  toastSuccessMock,
} = vi.hoisted(() => ({
  useCdcConnectorDetailsMock: vi.fn(),
  useNavigateMock: vi.fn(),
  useSearchMock: vi.fn(),
  pauseMutateAsyncMock: vi.fn(),
  resumeMutateAsyncMock: vi.fn(),
  restartMutateAsyncMock: vi.fn(),
  deleteMutateAsyncMock: vi.fn(),
  usePauseMutationMock: vi.fn(),
  useResumeMutationMock: vi.fn(),
  useRestartMutationMock: vi.fn(),
  useDeleteMutationMock: vi.fn(),
  refetchMock: vi.fn(),
  fitViewMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children?: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: useNavigateMock,
  useSearch: useSearchMock,
}));

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>();

  return {
    ...actual,
    Background: () => null,
    Controls: () => null,
    Handle: () => null,
    MiniMap: () => null,
    Panel: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
    ReactFlow: ({
      children,
      nodes = [],
      edges = [],
      onNodeClick,
      onEdgeClick,
    }: {
      children?: ReactNode;
      nodes?: Array<{ id: string; type?: string; data?: Record<string, unknown> }>;
      edges?: Array<{ id: string; label?: string }>;
      onNodeClick?: (event: unknown, node: (typeof nodes)[number]) => void;
      onEdgeClick?: (event: unknown, edge: (typeof edges)[number]) => void;
    }) => (
      <div data-testid="react-flow">
        <button
          type="button"
          onClick={() => {
            const node = nodes.find((item) => item.type === "connectorNode");
            if (node) onNodeClick?.({}, node);
          }}
        >
          Inspect connector node
        </button>
        <button
          type="button"
          onClick={() => {
            const edge = edges[0];
            if (edge) onEdgeClick?.({}, edge);
          }}
        >
          Inspect Kafka edge
        </button>
        {children}
      </div>
    ),
    useReactFlow: () => ({ fitView: fitViewMock }),
  };
});

vi.mock("../cdc.hooks", () => ({
  useCdcConnectorDetails: useCdcConnectorDetailsMock,
  usePauseCdcConnectorMutation: usePauseMutationMock,
  useResumeCdcConnectorMutation: useResumeMutationMock,
  useRestartCdcConnectorMutation: useRestartMutationMock,
  useDeleteCdcConnectorMutation: useDeleteMutationMock,
}));

vi.mock("sonner", () => ({
  toast: {
    error: toastErrorMock,
    success: toastSuccessMock,
  },
}));

vi.mock("@/components/atoms/dialog", () => ({
  Dialog: ({ open, children }: { open?: boolean; children?: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
}));

vi.mock("./add-connector-modal-database-aware", () => ({
  DatabaseAwareSourceConnectorModal: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Edit source connector" /> : null,
}));

vi.mock("./add-destination-connector-modal-database-aware", () => ({
  DatabaseAwareDestinationConnectorModal: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Edit destination connector" /> : null,
}));

import CDCConnectorDetailPage from "./cdc-connector-detail-page";

const lineage = {
  connectorName: "source-one",
  type: "source",
  status: "RUNNING",
  nodes: [
    {
      id: "source-one",
      label: "Orders Source",
      type: "SOURCE",
      layer: "source",
      status: "RUNNING",
      dbType: "POSTGRESQL",
      ip: "10.0.0.1",
      databaseIncludeList: [],
      schemaIncludeList: ["public"],
      tableIncludeList: ["orders"],
      topics: ["source-one.public.orders"],
    },
    {
      id: "sink-one",
      label: "Orders Sink",
      type: "SINK",
      layer: "destination",
      status: "RUNNING",
      dbType: "CLICKHOUSE",
      ip: "10.0.0.2",
      databaseIncludeList: [],
      schemaIncludeList: [],
      tableIncludeList: ["orders"],
      topics: [],
    },
  ],
  edges: [
    {
      id: "edge-1",
      source: "source-one",
      target: "sink-one",
      label: "source-one.public.orders",
    },
  ],
};

function setDetailState(overrides: Record<string, unknown> = {}) {
  useCdcConnectorDetailsMock.mockReturnValue({
    data: { data: lineage },
    isError: false,
    isLoading: false,
    refetch: refetchMock,
    ...overrides,
  });
}

beforeEach(() => {
  useNavigateMock.mockReturnValue(vi.fn());
  useSearchMock.mockReturnValue({ connector: "source-one" });
  refetchMock.mockReset().mockResolvedValue({});
  pauseMutateAsyncMock.mockReset().mockResolvedValue({});
  resumeMutateAsyncMock.mockReset().mockResolvedValue({});
  restartMutateAsyncMock.mockReset().mockResolvedValue({});
  deleteMutateAsyncMock.mockReset().mockResolvedValue({});
  usePauseMutationMock.mockReturnValue({ isPending: false, mutateAsync: pauseMutateAsyncMock });
  useResumeMutationMock.mockReturnValue({ isPending: false, mutateAsync: resumeMutateAsyncMock });
  useRestartMutationMock.mockReturnValue({ isPending: false, mutateAsync: restartMutateAsyncMock });
  useDeleteMutationMock.mockReturnValue({ isPending: false, mutateAsync: deleteMutateAsyncMock });
  fitViewMock.mockReset();
  toastErrorMock.mockReset();
  toastSuccessMock.mockReset();
  setDetailState();
});

describe("CDCConnectorDetailPage", () => {
  it("renders loading, error, and empty lineage states", () => {
    setDetailState({ data: undefined, isLoading: true });
    const view = render(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("Loading connector lineage...")).toBeInTheDocument();

    setDetailState({ data: undefined, isLoading: false, isError: true });
    view.rerender(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("Unable to load connector lineage.")).toBeInTheDocument();

    setDetailState({ data: { data: { ...lineage, nodes: [] } } });
    view.rerender(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("No connector lineage is available.")).toBeInTheDocument();
  });

  it("renders lineage details and handles flow inspection controls", async () => {
    render(<CDCConnectorDetailPage kind="source" />);

    expect(screen.getByRole("heading", { name: "Source: source-one" })).toBeInTheDocument();
    expect(screen.getByText("Postgresql")).toBeInTheDocument();
    expect(screen.getByTestId("react-flow")).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Fit view" })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));
    expect(fitViewMock).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Inspect Kafka edge" }));
    expect(screen.getByText("Kafka Topic")).toBeInTheDocument();
    expect(screen.getByText(/source-one->topic:source-one\.public\.orders/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Inspect connector node" }));
    expect(screen.getByRole("heading", { name: "Preview" })).toBeInTheDocument();
    expect(screen.getByText("Orders Source")).toBeInTheDocument();
  });

  it("pauses, resumes, restarts, edits, and deletes a connector", async () => {
    const navigate = vi.fn();
    useNavigateMock.mockReturnValue(navigate);
    render(<CDCConnectorDetailPage kind="source" />);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Pause" }));
    await waitFor(() =>
      expect(pauseMutateAsyncMock).toHaveBeenCalledWith({ name: "source-one", connectUrl: "" })
    );
    expect(toastSuccessMock).toHaveBeenCalledWith("Connector paused successfully");
    expect(screen.getByText("Paused")).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Resume" }));
    await waitFor(() =>
      expect(resumeMutateAsyncMock).toHaveBeenCalledWith({ name: "source-one", connectUrl: "" })
    );
    expect(toastSuccessMock).toHaveBeenCalledWith("Connector resumed successfully");

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Restart" }));
    await waitFor(() =>
      expect(restartMutateAsyncMock).toHaveBeenCalledWith({ name: "source-one", connectUrl: "" })
    );
    expect(toastSuccessMock).toHaveBeenCalledWith("Connector restart requested successfully");

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Edit source connector" })).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Delete connector?" })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete connector" }));
    await waitFor(() =>
      expect(deleteMutateAsyncMock).toHaveBeenCalledWith({ name: "source-one", connectUrl: "" })
    );
    expect(navigate).toHaveBeenCalledWith({ to: "/cdc-connector" });
    expect(toastSuccessMock).toHaveBeenCalledWith("Connector deleted successfully");
  });
});
