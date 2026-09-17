import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  ChevronDown,
  ChevronLeft,
  Loader2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import "@xyflow/react/dist/style.css";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCdcConnectorDetails } from "./cdc-form.hooks";
import { useCdcConnectorController } from "@/features/cdc/presentation/cdc-runtime.hooks";
import type {
  ConnectorLineage,
  ConnectorLineageEdge,
  ConnectorLineageNode,
} from "@/features/cdc/domain/cdc-read-model";
import { CdcReadFailure } from "@/features/cdc/application/cdc-read.failure";
import { cn } from "@/lib/utils";

import OptionsIcon from "./option-icon";
import { DatabaseAwareDestinationConnectorModal } from "./cdc-destination-modal";
import { DatabaseAwareSourceConnectorModal } from "./cdc-source-modal";

type ConnectorDetailKind = "source" | "destination";

type ConnectorCardData = {
  typeLabel: "SOURCE TYPE" | "DESTINATION TYPE";
  connectorLabel: string;
  name: string;
  databaseType: string;
  iconValue: string;
  iconColor: string;
  ip: string;
  schemaLabel?: string;
  schemaItems?: string[];
  tableItems: string[];
  topicItems: string[];
};

type SelectedFlowItem = { title: string; detail: string };
type ConnectorFlowNodeData = {
  connector: ConnectorCardData;
  collapsed: boolean;
  showTargetHandle: boolean;
  showSourceHandle: boolean;
  onToggle: (nodeId: string) => void;
  onInspect: (item: SelectedFlowItem) => void;
} & Record<string, unknown>;
type ConnectorFlowNode = Node<ConnectorFlowNodeData, "connectorNode">;
type TopicFlowNodeData = {
  topicName: string;
  showTargetHandle: boolean;
  showSourceHandle: boolean;
} & Record<string, unknown>;
type TopicFlowNode = Node<TopicFlowNodeData, "topicNode">;
type LineageFlowNode = ConnectorFlowNode | TopicFlowNode;

const nodeTypes = {
  connectorNode: ConnectorFlowNodeComponent,
  topicNode: TopicFlowNodeComponent,
};

export default function CDCConnectorDetailPage({ kind }: { kind: ConnectorDetailKind }) {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { connector?: string };
  const connector = search.connector?.trim() ?? "";
  const { data, error, isError, isLoading, refetch } = useCdcConnectorDetails(
    { connector, connectUrl: "" },
    Boolean(connector)
  );
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const lineage = data;
  const selectedNode = lineage?.nodes.find((node) => node.id === connector);
  const sourceConnectorName = lineage?.nodes.find((node) => node.kind === "source")?.id;
  const rawStatus = lineage?.status ?? selectedNode?.status ?? "Unknown";
  const status = formatLabel(rawStatus);
  const databaseType = formatLabel(selectedNode?.databaseType ?? "-");
  const controller = useCdcConnectorController({
    target: { name: connector },
    rawState: rawStatus,
  });

  const handleDelete = async () => {
    if (await controller.run("delete")) {
      void navigate({ to: "/cdc-connector" });
    }
  };

  if (!connector) {
    return (
      <section className="bg-card rounded-xl px-6 py-10" id={`cdc-connector-${kind}-detail`}>
        <h1 className="text-general-foreground text-xl font-semibold">Connector not specified</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Choose a connector from the CDC Connector list to view its details.
        </p>
        <Link
          to="/cdc-connector"
          className="text-primary mt-5 inline-flex text-sm font-medium hover:underline"
        >
          Back to connector list
        </Link>
      </section>
    );
  }

  return (
    <section className="bg-card rounded-xl" id={`cdc-connector-${kind}-detail`}>
      <div className="flex flex-col gap-6 px-6 pt-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <Link
              to="/cdc-connector"
              className="hover:bg-accent hover:text-accent-foreground mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-general-foreground truncate text-xl font-semibold">
                {formatLabel(kind)}: {lineage?.connectorName ?? connector}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex h-5 items-center gap-1 rounded-full px-2 text-xs font-semibold text-white",
                    status.toLowerCase() === "running" ? "bg-teal-600" : "bg-muted-foreground"
                  )}
                >
                  <Play className="h-3 w-3 fill-current" />
                  {status}
                </span>
                <span className="border-border bg-background text-foreground inline-flex h-5 items-center rounded-full border px-2 text-xs">
                  {databaseType}
                </span>
              </div>
            </div>
          </div>
          <DropdownMenu open={optionsOpen} onOpenChange={setOptionsOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                ref={optionsTriggerRef}
                className="bg-[#172554] text-white hover:bg-[#172554]/95"
              >
                <MoreHorizontal className="mr-2 h-4 w-4" />
                Options
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-general-background w-48 rounded-xl p-2 shadow-lg"
            >
              {controller.policy.pause && (
                <DropdownMenuItem
                  className="gap-3 px-3 py-2.5"
                  disabled={controller.isPending}
                  onSelect={() => void controller.run("pause")}
                >
                  <Pause className="h-4 w-4" />
                  {controller.pendingAction === "pause" ? "Pausing..." : "Pause"}
                </DropdownMenuItem>
              )}
              {controller.policy.resume && (
                <DropdownMenuItem
                  className="gap-3 px-3 py-2.5"
                  disabled={controller.isPending}
                  onSelect={() => void controller.run("resume")}
                >
                  <Play className="h-4 w-4" />
                  {controller.pendingAction === "resume" ? "Resuming..." : "Resume"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="gap-3 px-3 py-2.5"
                onSelect={() => {
                  setOptionsOpen(false);
                  setEditModalOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
              {controller.policy.restart && (
                <DropdownMenuItem
                  className="gap-3 px-3 py-2.5"
                  disabled={controller.isPending}
                  onSelect={() => void controller.run("restart")}
                >
                  <RotateCcw className="h-4 w-4" />
                  {controller.pendingAction === "restart" ? "Restarting..." : "Restart"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="gap-3 px-3 py-2.5 text-red-500 focus:bg-red-50 focus:text-red-600"
                disabled={controller.isPending}
                onSelect={() => {
                  setOptionsOpen(false);
                  requestAnimationFrame(() => setDeleteConfirmationOpen(true));
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="border-border border-t px-5 py-5">
        <ConnectorFlowCanvas
          lineage={lineage}
          error={isError ? error : null}
          isLoading={isLoading}
          onRetry={() => void refetch()}
        />
      </div>
      {kind === "source" ? (
        <DatabaseAwareSourceConnectorModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          editConnectorName={connector}
        />
      ) : (
        <DatabaseAwareDestinationConnectorModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          editConnectorName={connector}
          editSourceName={sourceConnectorName}
        />
      )}
      <Dialog open={deleteConfirmationOpen} onOpenChange={setDeleteConfirmationOpen}>
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            optionsTriggerRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Delete connector?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm leading-6">
            This permanently removes{" "}
            <span className="text-foreground font-semibold">{connector}</span> and all of its tasks.
            This action cannot be undone.
          </p>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              disabled={controller.isPending}
              onClick={() => setDeleteConfirmationOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={controller.isPending}
              onClick={() => void handleDelete()}
            >
              {controller.pendingAction === "delete" ? "Deleting..." : "Delete connector"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ConnectorFlowCanvas({
  lineage,
  error,
  isLoading,
  onRetry,
}: {
  lineage?: ConnectorLineage;
  error: Error | null;
  isLoading: boolean;
  onRetry: () => void;
}) {
  if (isLoading && !lineage) {
    return (
      <div className="border-border text-muted-foreground flex h-[620px] items-center justify-center gap-2 rounded-lg border text-sm">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading connector lineage...
      </div>
    );
  }

  if (error && !lineage) {
    return (
      <div
        role="alert"
        className="border-border text-muted-foreground flex h-[620px] flex-col items-center justify-center gap-3 rounded-lg border text-sm"
      >
        <p>
          {error instanceof CdcReadFailure && error.kind === "not-found"
            ? "Connector lineage was not found."
            : "Unable to load connector lineage."}
        </p>
        <Button variant="outline" onClick={onRetry}>
          Retry loading lineage
        </Button>
      </div>
    );
  }

  if (!lineage || lineage.nodes.length === 0) {
    return (
      <div className="border-border text-muted-foreground flex h-[620px] items-center justify-center rounded-lg border text-sm">
        No connector lineage is available.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="border-border bg-muted/40 flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm"
        >
          <span>Unable to refresh connector lineage. Showing the last available data.</span>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry refresh
          </Button>
        </div>
      )}
      <ConnectorReactFlowDiagram lineage={lineage} />
    </div>
  );
}

function ConnectorReactFlowDiagram({ lineage }: { lineage: ConnectorLineage }) {
  const [selectedItem, setSelectedItem] = useState<SelectedFlowItem | null>(null);
  const [previewConnector, setPreviewConnector] = useState<ConnectorCardData | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<LineageFlowNode>([]);
  const initialEdges = useMemo(() => createLineageEdges(lineage.edges), [lineage.edges]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const inspectItem = useCallback((item: SelectedFlowItem) => setSelectedItem(item), []);
  const toggleNode = useCallback(
    (nodeId: string) => {
      setNodes((currentNodes) =>
        currentNodes.map((node) => {
          if (node.id !== nodeId || node.type !== "connectorNode") return node;

          return {
            ...node,
            data: { ...node.data, collapsed: !node.data.collapsed },
          } as ConnectorFlowNode;
        })
      );
    },
    [setNodes]
  );
  const createNodes = useCallback(
    () => createLineageNodes(lineage.nodes, lineage.edges, toggleNode, inspectItem),
    [inspectItem, lineage.edges, lineage.nodes, toggleNode]
  );

  useEffect(() => {
    setNodes(createNodes());
    setEdges(initialEdges);
  }, [createNodes, initialEdges, setEdges, setNodes]);

  return (
    <div className="border-border bg-card relative h-[620px] overflow-hidden rounded-lg border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => {
          if (node.type === "topicNode") {
            setSelectedItem(null);
            return;
          }

          setPreviewConnector(node.data.connector);
        }}
        onEdgeClick={(_, edge) =>
          setSelectedItem({ title: String(edge.label ?? edge.id), detail: "Kafka Topic" })
        }
        nodesConnectable={false}
        edgesReconnectable={false}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.45}
        maxZoom={1.4}
        panOnScroll
        className="bg-card"
      >
        <Background color="#d4d4d4" gap={18} size={1} />
        <Controls showFitView={false} showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          className="bg-card! border-border! rounded-md! border!"
          nodeColor={(node) =>
            node.type === "topicNode"
              ? "#172554"
              : (node.data as ConnectorFlowNodeData).connector.typeLabel === "SOURCE TYPE"
                ? "#0D9488"
                : "#2563EB"
          }
        />
        <Panel position="top-left" className="m-3">
          <FitViewActionButton />
        </Panel>
        {selectedItem && (
          <Panel position="top-right" className="m-3">
            <div className="border-border bg-card min-w-[220px] rounded-md border px-3 py-2 shadow-xs">
              <p className="text-muted-foreground text-xs font-medium">{selectedItem.detail}</p>
              <p className="text-foreground mt-1 max-w-[280px] truncate text-sm font-semibold">
                {selectedItem.title}
              </p>
            </div>
          </Panel>
        )}
      </ReactFlow>
      <ConnectorPreviewDialog
        connector={previewConnector}
        onOpenChange={(open) => {
          if (!open) setPreviewConnector(null);
        }}
      />
    </div>
  );
}

function FitViewActionButton() {
  const { fitView } = useReactFlow();

  return (
    <Button
      variant="secondary"
      size="icon-sm"
      className="border-border bg-card border shadow-xs"
      onClick={() => void fitView()}
      title="Fit view"
    >
      <RotateCcw className="h-4 w-4" />
    </Button>
  );
}

function createLineageNodes(
  lineageNodes: readonly ConnectorLineageNode[],
  lineageEdges: readonly ConnectorLineageEdge[],
  onToggle: (nodeId: string) => void,
  onInspect: (item: SelectedFlowItem) => void
): LineageFlowNode[] {
  const sources = lineageNodes.filter(isSourceNode);
  const destinations = lineageNodes.filter((node) => !isSourceNode(node));

  const connectorNodes: ConnectorFlowNode[] = [...sources, ...destinations].map((node) => {
    const source = isSourceNode(node);
    const index = (source ? sources : destinations).indexOf(node);

    return {
      id: node.id,
      type: "connectorNode",
      position: { x: source ? 80 : 850, y: 80 + index * 285 },
      data: {
        connector: mapLineageNodeToCard(node),
        collapsed: false,
        showTargetHandle: lineageEdges.some((edge) => edge.target === node.id),
        showSourceHandle: lineageEdges.some((edge) => edge.source === node.id),
        onToggle,
        onInspect,
      },
    };
  });

  const topics = Array.from(
    new Set(lineageEdges.map((edge) => edge.label).filter((topic) => Boolean(topic)))
  );
  const topicNodes: TopicFlowNode[] = topics.map((topicName, index) => ({
    id: topicNodeId(topicName),
    type: "topicNode",
    position: { x: 440, y: 135 + index * 190 },
    data: {
      topicName,
      showTargetHandle: lineageEdges.some((edge) => edge.label === topicName),
      showSourceHandle: lineageEdges.some((edge) => edge.label === topicName),
    },
  }));

  return [...connectorNodes, ...topicNodes];
}

function createLineageEdges(lineageEdges: readonly ConnectorLineageEdge[]): Edge[] {
  const sourceToTopic = new Map<string, Edge>();
  const topicToDestination = new Map<string, Edge>();

  lineageEdges.forEach((edge) => {
    const topicId = topicNodeId(edge.label);
    const sourceEdgeId = `${edge.source}->${topicId}`;

    sourceToTopic.set(sourceEdgeId, {
      id: sourceEdgeId,
      source: edge.source,
      target: topicId,
      sourceHandle: "out",
      targetHandle: "in",
      type: "smoothstep",
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
      style: { stroke: "#2563EB", strokeWidth: 3 },
    });

    topicToDestination.set(edge.id, {
      id: edge.id,
      source: topicId,
      target: edge.target,
      sourceHandle: "out",
      targetHandle: "in",
      type: "smoothstep",
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
      style: { stroke: "#2563EB", strokeWidth: 3 },
    });
  });

  return [...sourceToTopic.values(), ...topicToDestination.values()];
}

function topicNodeId(topic: string) {
  return `topic:${topic}`;
}

function mapLineageNodeToCard(node: ConnectorLineageNode): ConnectorCardData {
  const databaseItems = node.databaseIncludeList.filter(Boolean);
  const schemaItems = node.schemaIncludeList.filter(Boolean);
  const isSource = isSourceNode(node);

  return {
    typeLabel: isSource ? "SOURCE TYPE" : "DESTINATION TYPE",
    connectorLabel: isSource ? "Source Connector Name" : "Destination Connector Name",
    name: node.label || node.id,
    databaseType: formatLabel(node.databaseType),
    iconValue: (node.databaseType || node.rawType).slice(0, 2).toUpperCase(),
    iconColor: isSource ? "#0D9488" : "#2563EB",
    ip: node.ip || "-",
    schemaLabel: databaseItems.length
      ? "Database Include List"
      : schemaItems.length
        ? "Schema Include List"
        : undefined,
    schemaItems: databaseItems.length ? databaseItems : schemaItems,
    tableItems: node.tableIncludeList.filter(Boolean),
    topicItems: node.topics.filter(Boolean),
  };
}

function isSourceNode(node: ConnectorLineageNode) {
  return node.kind === "source" || node.layer.toLowerCase() === "source";
}

function formatLabel(value: string) {
  if (!value || value === "-") return "-";

  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function ConnectorFlowNodeComponent({ id, data, selected }: NodeProps<ConnectorFlowNode>) {
  return (
    <div
      onDoubleClick={() =>
        data.onInspect({
          title: data.connector.name,
          detail: data.connector.typeLabel.replace(" TYPE", ""),
        })
      }
    >
      {data.showTargetHandle && (
        <Handle
          type="target"
          id="in"
          position={Position.Left}
          className="bg-card! h-3! w-3! border-2! border-blue-400!"
        />
      )}
      <ConnectorCard
        connector={data.connector}
        collapsed={data.collapsed}
        selected={selected}
        onToggle={(event) => {
          event.stopPropagation();
          data.onToggle(id);
        }}
      />
      {data.showSourceHandle && (
        <Handle
          type="source"
          id="out"
          position={Position.Right}
          className="bg-card! h-3! w-3! border-2! border-blue-400!"
        />
      )}
    </div>
  );
}

function TopicFlowNodeComponent({ data, selected }: NodeProps<TopicFlowNode>) {
  return (
    <div
      className={cn(
        "border-border bg-card w-[360px] rounded-[22px] border px-6 py-3 shadow-xs transition-shadow",
        selected && "ring-2 ring-blue-400"
      )}
    >
      {data.showTargetHandle && (
        <Handle
          type="target"
          id="in"
          position={Position.Left}
          className="bg-card! h-3! w-3! border-2! border-blue-400!"
        />
      )}
      <p className="text-muted-foreground text-xs font-bold tracking-wide">KAFKA TOPICS</p>
      <p className="text-foreground mt-2 text-sm font-semibold">{data.topicName}</p>
      {data.showSourceHandle && (
        <Handle
          type="source"
          id="out"
          position={Position.Right}
          className="bg-card! h-3! w-3! border-2! border-blue-400!"
        />
      )}
    </div>
  );
}

function ConnectorCard({
  connector,
  collapsed = false,
  selected = false,
  onToggle,
}: {
  connector: ConnectorCardData;
  collapsed?: boolean;
  selected?: boolean;
  onToggle?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <article
      className={cn(
        "border-border bg-card w-[280px] rounded-lg border shadow-xs transition-shadow",
        selected && "ring-2 ring-blue-400"
      )}
    >
      <header className="flex items-start gap-3 px-4 py-4">
        <OptionsIcon value={connector.iconValue} color={connector.iconColor} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#172554]">{connector.typeLabel}</p>
          <p className="text-foreground text-sm">{connector.databaseType}</p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="nodrag h-6 w-6 rounded-md"
          onClick={onToggle}
        >
          <ChevronDown
            className={cn("h-3.5 w-3.5 transition-transform", !collapsed && "rotate-180")}
          />
        </Button>
      </header>
      {!collapsed && (
        <div className="border-border space-y-4 border-t px-4 py-4">
          <DetailField label={connector.connectorLabel} value={connector.name} />
          <DetailField label="IP" value={connector.ip} />
          {connector.schemaLabel && connector.schemaItems && (
            <DetailTags label={connector.schemaLabel} values={connector.schemaItems} />
          )}
          <DetailTags label="Table Include List" values={connector.tableItems} />
        </div>
      )}
    </article>
  );
}

function ConnectorPreviewDialog({
  connector,
  onOpenChange,
}: {
  connector: ConnectorCardData | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isSource = connector?.typeLabel === "SOURCE TYPE";

  return (
    <Dialog open={Boolean(connector)} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[88vh] max-w-[calc(100%-2rem)] overflow-y-auto p-0 sm:max-w-2xl"
        showCloseButton
      >
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle>Preview</DialogTitle>
        </DialogHeader>
        {connector && (
          <div className="divide-y px-6 pb-6">
            <PreviewSection index={1} title="Connector Type">
              <PreviewItem
                label={isSource ? "Source DB Type" : "Destination DB Type"}
                value={connector.databaseType}
              />
              <PreviewItem label="Connector Name" value={connector.name} />
            </PreviewSection>
            <PreviewSection index={2} title="Database Connection">
              <PreviewItem label="Database Hostname / IP" value={connector.ip} />
            </PreviewSection>
            <PreviewSection
              index={3}
              title={isSource ? "Source Object Scope" : "Destination Object Scope"}
            >
              {connector.schemaLabel && (
                <PreviewList label={connector.schemaLabel} values={connector.schemaItems ?? []} />
              )}
              <PreviewList label="Table Include List" values={connector.tableItems} />
            </PreviewSection>
            <PreviewSection index={4} title="Kafka">
              <PreviewList label="Topics" values={connector.topicItems} />
            </PreviewSection>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PreviewSection({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="py-6">
      <div className="mb-5 flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
          {index}
        </span>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

function PreviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-sm font-semibold break-all">{value || "-"}</p>
    </div>
  );
}

function PreviewList({ label, values }: { label: string; values: string[] }) {
  return <PreviewItem label={label} value={values.length ? values.join(", ") : "-"} />;
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="text-foreground mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DetailTags({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) return null;

  return (
    <div>
      <p className="text-muted-foreground text-sm">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {values.map((value) => (
          <span
            key={value}
            className="border-border bg-background text-foreground rounded-full border px-2 py-0.5 text-xs font-semibold"
          >
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}
