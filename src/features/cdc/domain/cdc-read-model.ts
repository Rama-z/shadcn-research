export interface ConnectorEndpoint {
  readonly name: string;
  readonly type: string | null;
}

export interface ConnectorRelationship {
  readonly id: string;
  readonly source: ConnectorEndpoint | null;
  readonly destination: ConnectorEndpoint | null;
  readonly topic: string | null;
  readonly status: string;
}

export type ConnectorLineageNodeKind = "source" | "sink" | "unknown";

export interface ConnectorLineageNode {
  readonly id: string;
  readonly label: string;
  readonly kind: ConnectorLineageNodeKind;
  readonly rawType: string;
  readonly layer: string;
  readonly status: string;
  readonly databaseType: string;
  readonly ip: string | null;
  readonly databaseIncludeList: readonly string[];
  readonly schemaIncludeList: readonly string[];
  readonly tableIncludeList: readonly string[];
  readonly topics: readonly string[];
}

export interface ConnectorLineageEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label: string;
}

export interface ConnectorLineage {
  readonly connectorName: string;
  readonly type: string;
  readonly status: string;
  readonly nodes: readonly ConnectorLineageNode[];
  readonly edges: readonly ConnectorLineageEdge[];
}
