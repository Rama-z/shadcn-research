import { Link } from "@tanstack/react-router";
import {
  addEdge,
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
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { ChevronDown, ChevronLeft, Maximize2, MoreHorizontal, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState, type MouseEvent } from "react";
import "@xyflow/react/dist/style.css";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import OptionsIcon from "./option-icon";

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
};

type CDCConnectorDetailPageProps = {
  kind: ConnectorDetailKind;
};

type SelectedFlowItem = {
  title: string;
  detail: string;
};

type ConnectorFlowNodeData = {
  connector: ConnectorCardData;
  collapsed: boolean;
  onToggle: (nodeId: string) => void;
  onInspect: (item: SelectedFlowItem) => void;
} & Record<string, unknown>;

type TopicFlowNodeData = {
  topicName: string;
  onInspect: (item: SelectedFlowItem) => void;
} & Record<string, unknown>;

type ConnectorFlowNode = Node<ConnectorFlowNodeData, "connectorNode">;
type TopicFlowNode = Node<TopicFlowNodeData, "topicNode">;
type SourceFlowNode = ConnectorFlowNode | TopicFlowNode;

const sourceConnector: ConnectorCardData = {
  typeLabel: "SOURCE TYPE",
  connectorLabel: "Source Connector Name",
  name: "mysql-source-prod-v1",
  databaseType: "MySQL",
  iconValue: "MS",
  iconColor: "#0D9488",
  ip: "172.16.2.10:5432",
  schemaLabel: "Database Include List",
  schemaItems: ["subscriber_security", "session_state"],
  tableItems: ["hlr_auth_tokens", "device_handover_matrix", "roaming_session_events"],
};

const destinationConnectors: ConnectorCardData[] = [
  {
    typeLabel: "DESTINATION TYPE",
    connectorLabel: "Destination Connector Name",
    name: "mariaDB-destination-v1",
    databaseType: "MariaDB",
    iconValue: "MA",
    iconColor: "#2563EB",
    ip: "172.16.20.112:9000",
    schemaLabel: "Schema Include List",
    schemaItems: ["perimeter_firewall_rules"],
    tableItems: ["perimeter_anomaly_alert", "external_api_gateway_access"],
  },
  {
    typeLabel: "DESTINATION TYPE",
    connectorLabel: "Destination Connector Name",
    name: "oracle-destination-v1",
    databaseType: "Oracle",
    iconValue: "OR",
    iconColor: "#B91C1C",
    ip: "172.16.30.8:1521",
    schemaLabel: "Schema Include List",
    schemaItems: ["perimeter_firewall_rules"],
    tableItems: ["perimeter_anomaly_alert", "external_api_gateway_access"],
  },
];

const topicName = "mysql_flat_v2.cdc_test.mysql_mariadb_oracle_sample";

const sourceInitialEdges: Edge[] = [
  {
    id: "source-topic",
    source: "source-mysql",
    target: "topic-main",
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
    style: { stroke: "#2563EB", strokeWidth: 3 },
  },
  {
    id: "topic-mariadb",
    source: "topic-main",
    target: "destination-mariadb",
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
    style: { stroke: "#2563EB", strokeWidth: 3 },
  },
  {
    id: "topic-oracle",
    source: "topic-main",
    target: "destination-oracle",
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
    style: { stroke: "#84A33C", strokeWidth: 3 },
  },
];

const destinationInitialEdges: Edge[] = [
  {
    id: "source-topic",
    source: "source-mysql",
    target: "topic-main",
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
    style: { stroke: "#2563EB", strokeWidth: 3 },
  },
  {
    id: "topic-oracle",
    source: "topic-main",
    target: "destination-oracle",
    sourceHandle: "out",
    targetHandle: "in",
    type: "smoothstep",
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
    style: { stroke: "#84A33C", strokeWidth: 3 },
  },
];

const sourceNodeTypes = {
  connectorNode: ConnectorFlowNodeComponent,
  topicNode: TopicFlowNodeComponent,
};

export default function CDCConnectorDetailPage({ kind }: CDCConnectorDetailPageProps) {
  const focusedDestination = destinationConnectors[1];
  const title =
    kind === "source"
      ? `Source: ${sourceConnector.name}`
      : `Destination: ${focusedDestination.name}`;
  const databaseType =
    kind === "source" ? sourceConnector.databaseType : focusedDestination.databaseType;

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
              <h1 className="text-general-foreground truncate text-xl font-semibold">{title}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex h-5 items-center gap-1 rounded-full bg-teal-600 px-2 text-xs font-semibold text-white">
                  <Play className="h-3 w-3 fill-current" />
                  Running
                </span>
                <span className="border-border bg-background text-foreground inline-flex h-5 items-center rounded-full border px-2 text-xs">
                  {databaseType}
                </span>
              </div>
            </div>
          </div>

          <Button className="bg-[#172554] text-white hover:bg-[#172554]/95">
            <MoreHorizontal className="mr-2 h-4 w-4" />
            Options
          </Button>
        </div>
      </div>

      <div className="border-border border-t px-5 py-5">
        <ConnectorFlowCanvas kind={kind} />
      </div>
    </section>
  );
}

function ConnectorFlowCanvas({ kind }: { kind: ConnectorDetailKind }) {
  if (kind === "source") {
    return <SourceFlowDiagram />;
  }

  return <DestinationFlowDiagram />;
}

function SourceFlowDiagram() {
  return (
    <ConnectorReactFlowDiagram
      createNodes={createSourceFlowNodes}
      initialEdges={sourceInitialEdges}
    />
  );
}

function DestinationFlowDiagram() {
  return (
    <ConnectorReactFlowDiagram
      createNodes={createDestinationFlowNodes}
      initialEdges={destinationInitialEdges}
    />
  );
}

function ConnectorReactFlowDiagram({
  createNodes,
  initialEdges,
}: {
  createNodes: (
    onToggle: (nodeId: string) => void,
    onInspect: (item: SelectedFlowItem) => void
  ) => SourceFlowNode[];
  initialEdges: Edge[];
}) {
  const [selectedItem, setSelectedItem] = useState<SelectedFlowItem | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<SourceFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const inspectItem = useCallback((item: SelectedFlowItem) => {
    setSelectedItem(item);
  }, []);

  const toggleNode = useCallback(
    (nodeId: string) => {
      setNodes((currentNodes) =>
        currentNodes.map((node) => {
          if (node.id !== nodeId || node.type !== "connectorNode") {
            return node;
          }

          return {
            ...node,
            data: {
              ...node.data,
              collapsed: !node.data.collapsed,
            },
          };
        })
      );
    },
    [setNodes]
  );

  const resetLayout = useCallback(() => {
    setNodes(createNodes(toggleNode, inspectItem));
    setEdges(initialEdges);
    setSelectedItem(null);
  }, [createNodes, initialEdges, inspectItem, setEdges, setNodes, toggleNode]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((currentEdges) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            animated: true,
            markerEnd: { type: MarkerType.ArrowClosed, color: "#2563EB" },
            style: { stroke: "#2563EB", strokeWidth: 3 },
          },
          currentEdges
        )
      );
    },
    [setEdges]
  );

  const onNodeClick = useCallback((_: MouseEvent, node: SourceFlowNode) => {
    if (node.type === "connectorNode") {
      setSelectedItem({
        title: node.data.connector.name,
        detail: node.data.connector.typeLabel.replace(" TYPE", ""),
      });
      return;
    }

    setSelectedItem({
      title: node.data.topicName,
      detail: "Kafka Topic",
    });
  }, []);

  const onEdgeClick = useCallback((_: MouseEvent, edge: Edge) => {
    setSelectedItem({
      title: edge.id,
      detail: `${edge.source} -> ${edge.target}`,
    });
  }, []);

  useEffect(() => {
    setNodes(createNodes(toggleNode, inspectItem));
  }, [createNodes, inspectItem, setNodes, toggleNode]);

  return (
    <div className="border-border bg-card relative h-[620px] overflow-hidden rounded-lg border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={sourceNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.45}
        maxZoom={1.4}
        panOnScroll
        className="bg-card"
      >
        <Background color="#d4d4d4" gap={18} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          className="!bg-card !border-border !rounded-md !border"
          nodeColor={(node) => {
            if (node.type === "topicNode") return "#172554";
            return node.id.includes("source") ? "#0D9488" : "#2563EB";
          }}
        />
        <Panel position="top-left" className="m-3 flex gap-2">
          <Button
            variant="secondary"
            size="icon-sm"
            className="border-border bg-card border shadow-xs"
            onClick={resetLayout}
            title="Reset layout"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            className="border-border bg-card border shadow-xs"
            onClick={() => setSelectedItem(null)}
            title="Clear selection"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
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
    </div>
  );
}

function createSourceFlowNodes(
  onToggle: (nodeId: string) => void,
  onInspect: (item: SelectedFlowItem) => void
): SourceFlowNode[] {
  return [
    {
      id: "source-mysql",
      type: "connectorNode",
      position: { x: 90, y: 270 },
      data: {
        connector: sourceConnector,
        collapsed: false,
        onToggle,
        onInspect,
      },
    },
    {
      id: "topic-main",
      type: "topicNode",
      position: { x: 435, y: 300 },
      data: {
        topicName,
        onInspect,
      },
    },
    {
      id: "destination-mariadb",
      type: "connectorNode",
      position: { x: 845, y: 30 },
      data: {
        connector: destinationConnectors[0],
        collapsed: false,
        onToggle,
        onInspect,
      },
    },
    {
      id: "destination-oracle",
      type: "connectorNode",
      position: { x: 845, y: 365 },
      data: {
        connector: destinationConnectors[1],
        collapsed: false,
        onToggle,
        onInspect,
      },
    },
  ];
}

function createDestinationFlowNodes(
  onToggle: (nodeId: string) => void,
  onInspect: (item: SelectedFlowItem) => void
): SourceFlowNode[] {
  return [
    {
      id: "source-mysql",
      type: "connectorNode",
      position: { x: 110, y: 245 },
      data: {
        connector: sourceConnector,
        collapsed: false,
        onToggle,
        onInspect,
      },
    },
    {
      id: "topic-main",
      type: "topicNode",
      position: { x: 470, y: 295 },
      data: {
        topicName,
        onInspect,
      },
    },
    {
      id: "destination-oracle",
      type: "connectorNode",
      position: { x: 875, y: 245 },
      data: {
        connector: destinationConnectors[1],
        collapsed: false,
        onToggle,
        onInspect,
      },
    },
  ];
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
      <Handle
        type="target"
        id="in"
        position={Position.Left}
        className="!bg-card !h-3 !w-3 !border-2 !border-blue-400"
      />
      <ConnectorCard
        connector={data.connector}
        collapsed={data.collapsed}
        selected={selected}
        onToggle={(event) => {
          event.stopPropagation();
          data.onToggle(id);
        }}
      />
      <Handle
        type="source"
        id="out"
        position={Position.Right}
        className="!bg-card !h-3 !w-3 !border-2 !border-blue-400"
      />
    </div>
  );
}

function TopicFlowNodeComponent({ data, selected }: NodeProps<TopicFlowNode>) {
  return (
    <div
      className={cn(
        "border-border bg-card w-[360px] rounded-lg border px-4 py-3 shadow-xs transition-shadow",
        selected && "ring-2 ring-blue-400"
      )}
      onDoubleClick={() => data.onInspect({ title: data.topicName, detail: "Kafka Topic" })}
    >
      <Handle
        type="target"
        id="in"
        position={Position.Left}
        className="!bg-card !h-3 !w-3 !border-2 !border-blue-400"
      />
      <p className="text-muted-foreground text-xs font-medium">KAFKA TOPICS</p>
      <p className="text-foreground mt-1 truncate text-sm font-semibold">{data.topicName}</p>
      <Handle
        type="source"
        id="out"
        position={Position.Right}
        className="!bg-card !h-3 !w-3 !border-2 !border-blue-400"
      />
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

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="text-foreground mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DetailTags({ label, values }: { label: string; values: string[] }) {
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
