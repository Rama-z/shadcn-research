import { describe, expect, it, vi } from "vitest";

import { CdcReadFailure } from "../application/cdc-read.failure";
import { createCdcReadHttpGateway } from "./cdc-read.http-gateway";

const lineage = {
  connectorName: "source-one",
  type: "SOURCE",
  status: "RUNNING",
  nodes: [
    {
      id: "source-one",
      label: "Orders Source",
      type: "SOURCE",
      layer: "source",
      status: "RUNNING",
      dbType: "POSTGRESQL",
      ip: null,
      databaseIncludeList: [],
      schemaIncludeList: ["public"],
      tableIncludeList: ["orders"],
      topics: ["orders"],
    },
    {
      id: "sink-one",
      label: "Orders Sink",
      type: "CUSTOM_DESTINATION",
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
  edges: [{ id: "edge-one", source: "source-one", target: "sink-one", label: "orders" }],
};

describe("CdcReadGateway", () => {
  it("maps aliases into deterministic relationship models and preserves duplicates", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            source: "postgres_sql",
            source_connector_name: "source-one",
            destination_type: "clickhouse_db",
            connector_name_destination: "sink-one",
            topic_kafka: "orders-topic",
            connector_status: "running",
          },
          {
            sourceType: "postgres_sql",
            connectorSourceName: "source-one",
            destinationType: "clickhouse_db",
            destinationConnectorName: "sink-one",
            topic: "orders-topic",
            status: "running",
          },
          {
            destinationType: "kafka",
            destinationConnectorName: "mirror-only",
            status: "paused",
          },
        ],
      },
    });
    const gateway = createCdcReadHttpGateway({ get });

    await expect(gateway.listRelationships()).resolves.toEqual([
      {
        id: "source-one--sink-one--orders-topic",
        source: { name: "source-one", type: "postgres_sql" },
        destination: { name: "sink-one", type: "clickhouse_db" },
        topic: "orders-topic",
        status: "running",
      },
      {
        id: "source-one--sink-one--orders-topic--2",
        source: { name: "source-one", type: "postgres_sql" },
        destination: { name: "sink-one", type: "clickhouse_db" },
        topic: "orders-topic",
        status: "running",
      },
      {
        id: "none--mirror-only--none",
        source: null,
        destination: { name: "mirror-only", type: "kafka" },
        topic: null,
        status: "paused",
      },
    ]);
    expect(get).toHaveBeenCalledWith("/cdc/api/lineage/table", { params: undefined });
  });

  it("normalizes the lineage query and maps unknown node types", async () => {
    const get = vi.fn().mockResolvedValue({ data: { success: true, data: lineage } });
    const gateway = createCdcReadHttpGateway({ get });

    const result = await gateway.getLineage({
      connector: " source-one ",
      connectUrl: "  http://connect.internal:8083  ",
    });

    expect(result.nodes[0]).toMatchObject({
      id: "source-one",
      kind: "source",
      rawType: "SOURCE",
      databaseType: "POSTGRESQL",
    });
    expect(result.nodes[1]).toMatchObject({ kind: "unknown", rawType: "CUSTOM_DESTINATION" });
    expect(get).toHaveBeenCalledWith("/cdc/api/lineage/connector-details", {
      params: {
        connector: "source-one",
        connect_url: "http://connect.internal:8083",
      },
    });
  });

  it("omits an empty connect URL from the wire request", async () => {
    const get = vi.fn().mockResolvedValue({ data: { success: true, data: lineage } });
    const gateway = createCdcReadHttpGateway({ get });

    await gateway.getLineage({ connector: "source-one", connectUrl: "  " });

    expect(get).toHaveBeenCalledWith("/cdc/api/lineage/connector-details", {
      params: { connector: "source-one" },
    });
  });

  it.each([
    {
      name: "a malformed envelope",
      payload: { success: "yes", data: [] },
      message: "CDC response did not match the expected contract.",
    },
    {
      name: "a relationship without either connector",
      payload: { success: true, data: [{ topic: "orders" }] },
      message: "CDC connector relationship is missing both connector names.",
    },
  ])("rejects $name as a contract failure", async ({ payload, message }) => {
    const gateway = createCdcReadHttpGateway({ get: vi.fn().mockResolvedValue({ data: payload }) });

    await expect(gateway.listRelationships()).rejects.toMatchObject({
      kind: "contract",
      message,
    });
  });

  it.each([
    {
      name: "duplicate node identities",
      data: { ...lineage, nodes: [lineage.nodes[0], lineage.nodes[0]], edges: [] },
      message: "CDC lineage contains a duplicate node identity.",
    },
    {
      name: "a dangling edge",
      data: {
        ...lineage,
        edges: [{ id: "dangling", source: "source-one", target: "missing", label: "orders" }],
      },
      message: "CDC lineage contains an edge without a valid node.",
    },
  ])("rejects lineage with $name", async ({ data, message }) => {
    const gateway = createCdcReadHttpGateway({
      get: vi.fn().mockResolvedValue({ data: { success: true, data } }),
    });

    await expect(gateway.getLineage({ connector: "source-one" })).rejects.toMatchObject({
      kind: "contract",
      message,
    });
  });

  it("maps HTTP and transport failures without leaking their raw messages", async () => {
    const forbidden = Object.assign(new Error("secret backend message"), {
      isAxiosError: true,
      response: { status: 403 },
      toJSON: () => ({}),
    });
    const forbiddenGateway = createCdcReadHttpGateway({
      get: vi.fn().mockRejectedValue(forbidden),
    });

    await expect(forbiddenGateway.listRelationships()).rejects.toMatchObject({
      kind: "forbidden",
      message: "CDC request was forbidden.",
    });

    const transientGateway = createCdcReadHttpGateway({
      get: vi.fn().mockRejectedValue(new Error("socket details")),
    });
    await expect(transientGateway.listRelationships()).rejects.toMatchObject({
      kind: "transient",
      message: "CDC request failed.",
    } satisfies Partial<CdcReadFailure>);
  });
});
