import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CdcReadFailure } from "../application/cdc-read.failure";

const {
  useCdcConnectorDetailsMock,
  useNavigateMock,
  useSearchMock,
  useCdcConnectorControllerMock,
  controllerRunMock,
  refetchMock,
  fitViewMock,
} = vi.hoisted(() => ({
  useCdcConnectorDetailsMock: vi.fn(),
  useNavigateMock: vi.fn(),
  useSearchMock: vi.fn(),
  useCdcConnectorControllerMock: vi.fn(),
  controllerRunMock: vi.fn(),
  refetchMock: vi.fn(),
  fitViewMock: vi.fn(),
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

vi.mock("./cdc-form.hooks", () => ({
  useCdcConnectorDetails: useCdcConnectorDetailsMock,
}));

vi.mock("./cdc-runtime.hooks", () => ({
  useCdcConnectorController: useCdcConnectorControllerMock,
}));

vi.mock("@/components/atoms/dialog", () => ({
  Dialog: ({ open, children }: { open?: boolean; children?: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
}));

vi.mock("./cdc-source-modal", () => ({
  DatabaseAwareSourceConnectorModal: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Edit source connector" /> : null,
}));

vi.mock("./cdc-destination-modal", () => ({
  DatabaseAwareDestinationConnectorModal: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Edit destination connector" /> : null,
}));

import CDCConnectorDetailPage from "./cdc-connector-detail.page";

const lineage = {
  connectorName: "source-one",
  type: "source",
  status: "RUNNING",
  nodes: [
    {
      id: "source-one",
      label: "Orders Source",
      kind: "source",
      rawType: "SOURCE",
      layer: "source",
      status: "RUNNING",
      databaseType: "POSTGRESQL",
      ip: "10.0.0.1",
      databaseIncludeList: [],
      schemaIncludeList: ["public"],
      tableIncludeList: ["orders"],
      topics: ["source-one.public.orders"],
    },
    {
      id: "sink-one",
      label: "Orders Sink",
      kind: "sink",
      rawType: "SINK",
      layer: "destination",
      status: "RUNNING",
      databaseType: "CLICKHOUSE",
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
    data: lineage,
    error: null,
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
  controllerRunMock.mockReset().mockResolvedValue(true);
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
  fitViewMock.mockReset();
  setDetailState();
});

describe("CDCConnectorDetailPage", () => {
  it("rejects detail navigation without a connector name", () => {
    useSearchMock.mockReturnValue({});

    render(<CDCConnectorDetailPage kind="source" />);

    expect(screen.getByRole("heading", { name: "Connector not specified" })).toBeInTheDocument();
    expect(
      screen.getByText("Choose a connector from the CDC Connector list to view its details.")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to connector list" })).toHaveAttribute(
      "href",
      "/cdc-connector"
    );
    expect(useCdcConnectorDetailsMock).toHaveBeenCalledWith(
      { connector: "", connectUrl: "" },
      false
    );
  });

  it("renders loading, error, and empty lineage states", () => {
    setDetailState({ data: undefined, isLoading: true });
    const view = render(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("Loading connector lineage...")).toBeInTheDocument();

    setDetailState({
      data: undefined,
      error: new Error("transport failed"),
      isLoading: false,
      isError: true,
    });
    view.rerender(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("Unable to load connector lineage.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry loading lineage" }));
    expect(refetchMock).toHaveBeenCalledOnce();

    setDetailState({ data: { ...lineage, nodes: [] } });
    view.rerender(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("No connector lineage is available.")).toBeInTheDocument();
  });

  it("distinguishes not-found and stale refresh failures", () => {
    setDetailState({
      data: undefined,
      error: new CdcReadFailure("not-found", "not found"),
      isError: true,
    });
    const view = render(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByText("Connector lineage was not found.")).toBeInTheDocument();

    setDetailState({ data: lineage, error: new Error("refresh failed"), isError: true });
    view.rerender(<CDCConnectorDetailPage kind="source" />);
    expect(screen.getByTestId("react-flow")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to refresh connector lineage. Showing the last available data."
    );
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

  it("shows only the allowed transition and waits for refreshed backend status", async () => {
    render(<CDCConnectorDetailPage kind="source" />);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    expect(screen.getByRole("menuitem", { name: "Pause" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Resume" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Restart" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Pause" }));

    await waitFor(() => expect(controllerRunMock).toHaveBeenCalledWith("pause"));
    expect(screen.getByText("Running")).toBeInTheDocument();
  });

  it("restarts a failed connector and navigates only after delete succeeds", async () => {
    const navigate = vi.fn();
    useNavigateMock.mockReturnValue(navigate);
    setDetailState({ data: { ...lineage, status: "FAILED" } });
    render(<CDCConnectorDetailPage kind="source" />);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    expect(screen.queryByRole("menuitem", { name: "Pause" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Restart" }));
    await waitFor(() => expect(controllerRunMock).toHaveBeenCalledWith("restart"));

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(screen.getByRole("dialog", { name: "Edit source connector" })).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Delete connector?" })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete connector" }));
    await waitFor(() => expect(controllerRunMock).toHaveBeenCalledWith("delete"));
    expect(navigate).toHaveBeenCalledWith({ to: "/cdc-connector" });
  });
});
