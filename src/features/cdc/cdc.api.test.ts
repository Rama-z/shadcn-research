import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, putMock, requestMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  requestMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
    post: postMock,
    put: putMock,
    request: requestMock,
  },
}));

import {
  checkCdcPublicationAvailability,
  checkCdcSlotAvailability,
  createCdcKafkaConnector,
  createCdcSinkConnector,
  createCdcSourceConnector,
  deleteCdcConnector,
  getCdcConnectorConfig,
  getCdcConnectorDetails,
  getCdcConnectorStatus,
  getCdcConnectors,
  pauseCdcConnector,
  restartCdcConnector,
  resumeCdcConnector,
  testCdcDatabaseConnection,
  testCdcKafkaConnection,
  uploadCdcSslFile,
  updateCdcKafkaConnector,
  updateCdcSinkConnector,
  updateCdcSourceConnector,
} from "./cdc.api";

describe("CDC API", () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    putMock.mockReset();
    requestMock.mockReset();
  });

  it("maps connector metadata into table rows and supports backend aliases", async () => {
    getMock.mockResolvedValue({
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
            sourceType: "mysql",
            connectorSourceName: "source-two",
            destinationType: "kafka_cluster",
            destinationConnectorName: "sink-two",
            topic: "customers-topic",
            status: "paused",
          },
          {
            source: null,
            sourceConnectorName: null,
            destinationType: null,
            destinationConnectorName: null,
            topicKafka: null,
            connectorStatus: null,
          },
        ],
        error: { message: "ignored when successful" },
      },
    });

    await expect(getCdcConnectors()).resolves.toEqual({
      data: {
        content: [
          {
            id: 1,
            source: "Postgres Sql",
            sourceConnectorName: "source-one",
            destinationType: "Clickhouse Db",
            destinationConnectorName: "sink-one",
            topicKafka: "orders-topic",
            status: "Running",
            action: "",
          },
          {
            id: 2,
            source: "Mysql",
            sourceConnectorName: "source-two",
            destinationType: "Kafka Cluster",
            destinationConnectorName: "sink-two",
            topicKafka: "customers-topic",
            status: "Paused",
            action: "",
          },
          {
            id: 3,
            source: "-",
            sourceConnectorName: "-",
            destinationType: "-",
            destinationConnectorName: "-",
            topicKafka: "-",
            status: "-",
            action: "",
          },
        ],
        totalPages: 1,
        totalElements: 3,
      },
      status: "success",
      message: "ignored when successful",
    });
    expect(getMock).toHaveBeenCalledWith("/cdc/api/lineage/table", { params: undefined });
  });

  it("maps an unsuccessful connector-list response without throwing", async () => {
    getMock.mockResolvedValue({
      data: { success: false, data: null, error: { message: "No data" } },
    });

    await expect(getCdcConnectors()).resolves.toMatchObject({
      data: { content: [], totalElements: 0 },
      status: "error",
      message: "No data",
    });
  });

  it("tests a database connection and returns the backend response", async () => {
    const response = { success: true, data: { connected: true } };
    const payload = {
      type: "POSTGRESQL",
      host: "db.internal",
      port: 5432,
      databaseName: "orders",
      username: "cdc",
      password: "secret",
    };
    postMock.mockResolvedValue({ data: response });

    await expect(testCdcDatabaseConnection(payload)).resolves.toBe(response);
    expect(postMock).toHaveBeenCalledWith("/cdc/api/connect", payload);
  });

  it.each([
    [
      { success: false, data: { connected: true }, message: "Backend rejected" },
      "Backend rejected",
    ],
    [
      { success: true, data: { connected: false, error: "Invalid credentials" } },
      "Invalid credentials",
    ],
    [
      { success: true, data: { connected: false }, error: { message: "Connection refused" } },
      "Connection refused",
    ],
    [{ success: true, data: { connected: false }, message: "Timed out" }, "Timed out"],
    [
      { success: true, data: { connected: false } },
      "Connection test did not confirm a successful database connection",
    ],
  ])("rejects an unsuccessful database connection with %s", async (response, message) => {
    postMock.mockResolvedValue({ data: response });

    await expect(
      testCdcDatabaseConnection({
        type: "MYSQL",
        host: "db.internal",
        port: 3306,
        databaseName: "orders",
        username: "cdc",
        password: "secret",
      })
    ).rejects.toThrow(message);
  });

  it("tests Kafka connectivity and uses the generic failure when no message is available", async () => {
    postMock.mockResolvedValue({ data: { success: true, data: { connected: true } } });
    await expect(testCdcKafkaConnection()).resolves.toEqual({
      success: true,
      data: { connected: true },
    });
    expect(postMock).toHaveBeenCalledWith("/cdc/api/kafka/test");

    postMock.mockResolvedValue({ data: { success: true, data: { connected: false } } });
    await expect(testCdcKafkaConnection()).rejects.toThrow(
      "Connection test did not confirm a successful Kafka connection"
    );
  });

  it("checks slot and publication availability", async () => {
    getMock
      .mockResolvedValueOnce({ data: { success: true, data: true } })
      .mockResolvedValueOnce({ data: { success: true, data: false } });

    await expect(checkCdcSlotAvailability("cdc_slot_order")).resolves.toBe(true);
    await expect(checkCdcPublicationAvailability("dbz_publication")).resolves.toBe(false);

    expect(getMock).toHaveBeenNthCalledWith(1, "/cdc/api/connectors/slot-availability", {
      params: { name: "cdc_slot_order" },
    });
    expect(getMock).toHaveBeenNthCalledWith(2, "/cdc/api/connectors/publication-availability", {
      params: { name: "dbz_publication" },
    });
  });

  it("uploads an SSL file with the selected connector target", async () => {
    const file = new File(["certificate"], "client.crt", { type: "application/x-x509-ca-cert" });
    const path = "/data/ssl/db/clickhouse-ssl/client.crt";
    postMock.mockResolvedValue({ data: { success: true, data: { path } } });

    await expect(uploadCdcSslFile(file, "CLICKHOUSE")).resolves.toBe(path);

    const [endpoint, body, options] = postMock.mock.calls[0] as [
      string,
      FormData,
      { headers: Record<string, string> },
    ];
    expect(endpoint).toBe("/cdc/api/ssl/upload");
    expect(body.get("file")).toBe(file);
    expect(body.get("target")).toBe("CLICKHOUSE");
    expect(options).toEqual({ headers: { "Content-Type": "multipart/form-data" } });
  });

  it("creates source, sink, and Kafka connectors with the correct endpoints", async () => {
    const sourcePayload = { name: "source-one", config: { "tasks.max": "1" } };
    const sinkPayload = { name: "sink-one", config: { topics: "orders" } };
    const kafkaPayload = {
      name: "mirror-one",
      config: { topics: "orders", "connector.class": "MirrorSourceConnector" },
      connectUrl: "http://connect.internal:8083",
    };
    const response = { success: true, data: { id: "connector-1" } };
    postMock.mockResolvedValue({ data: response });

    await expect(createCdcSourceConnector(sourcePayload)).resolves.toBe(response);
    await expect(createCdcSinkConnector(sinkPayload)).resolves.toBe(response);
    await expect(createCdcKafkaConnector(kafkaPayload)).resolves.toBe(response);

    expect(postMock).toHaveBeenNthCalledWith(1, "/cdc/api/connectors/source", sourcePayload, {
      params: { connect_url: undefined },
    });
    expect(postMock).toHaveBeenNthCalledWith(2, "/cdc/api/connectors/sink", sinkPayload, {
      params: { connect_url: undefined },
    });
    expect(postMock).toHaveBeenNthCalledWith(
      3,
      "/cdc/api/connectors/kafka",
      { name: kafkaPayload.name, config: kafkaPayload.config },
      { params: { connect_url: kafkaPayload.connectUrl } }
    );
  });

  it("normalizes connector creation failures from response and network errors", async () => {
    postMock.mockResolvedValue({
      data: { success: false, error: { message: "Name is already used" } },
    });
    await expect(createCdcSinkConnector({ name: "duplicate", config: {} })).rejects.toMatchObject({
      message: "Name is already used",
    });

    const responseError = {
      response: { data: { error: { message: "Connect service unavailable" } } },
    };
    postMock.mockRejectedValueOnce(responseError);
    await expect(
      createCdcSourceConnector({ name: "source-one", config: {} })
    ).rejects.toMatchObject({
      message: "Connect service unavailable",
      cause: responseError,
    });

    postMock.mockRejectedValueOnce(new Error("socket closed"));
    await expect(createCdcKafkaConnector({ name: "mirror-one", config: {} })).rejects.toMatchObject(
      {
        message: "socket closed",
      }
    );

    postMock.mockRejectedValueOnce("unknown failure");
    await expect(createCdcSinkConnector({ name: "sink-one", config: {} })).rejects.toMatchObject({
      message: "Failed to create sink connector",
    });
  });

  it("gets connector config in both nested and flat backend formats", async () => {
    getMock.mockResolvedValueOnce({
      data: { success: true, data: { name: "source-one", config: { host: "db.internal" } } },
    });
    await expect(
      getCdcConnectorConfig({ name: "source one", connectUrl: "http://connect" })
    ).resolves.toEqual({ name: "source-one", config: { host: "db.internal" } });
    expect(getMock).toHaveBeenCalledWith("/cdc/api/connectors/source%20one/config", {
      params: { connect_url: "http://connect" },
    });

    getMock.mockResolvedValueOnce({
      data: { success: true, data: { "connector.class": "PostgresConnector" } },
    });
    await expect(getCdcConnectorConfig({ name: "source-two", connectUrl: "" })).resolves.toEqual({
      name: "source-two",
      config: { "connector.class": "PostgresConnector" },
    });

    getMock.mockResolvedValueOnce({ data: { success: true, data: null } });
    await expect(getCdcConnectorConfig({ name: "source-three", connectUrl: "" })).resolves.toEqual({
      name: "source-three",
      config: {},
    });
  });

  it("rejects failed config responses", async () => {
    getMock.mockResolvedValue({
      data: { success: false, error: { message: "Configuration unavailable" } },
    });

    await expect(getCdcConnectorConfig({ name: "source-one", connectUrl: "" })).rejects.toThrow(
      "Configuration unavailable"
    );
  });

  it("updates source, sink, and Kafka connector configurations", async () => {
    const response = { success: true, data: { updated: true } };
    putMock.mockResolvedValue({ data: response });

    await expect(updateCdcSourceConnector("source one", { host: "db" })).resolves.toBe(response);
    await expect(updateCdcSinkConnector("sink one", { table: "orders" })).resolves.toBe(response);
    await expect(
      updateCdcKafkaConnector("mirror one", { topics: "orders", enabled: true }, "http://connect")
    ).resolves.toBe(response);

    expect(putMock).toHaveBeenNthCalledWith(
      1,
      "/cdc/api/connectors/source/source%20one/config",
      { name: "source one", config: { host: "db" } },
      { params: { connect_url: undefined } }
    );
    expect(putMock).toHaveBeenNthCalledWith(
      2,
      "/cdc/api/connectors/sink/sink%20one/config",
      { name: "sink one", config: { table: "orders" } },
      { params: { connect_url: undefined } }
    );
    expect(putMock).toHaveBeenNthCalledWith(
      3,
      "/cdc/api/connectors/kafka/mirror%20one/config",
      { name: "mirror one", config: { topics: "orders", enabled: true } },
      { params: { connect_url: "http://connect" } }
    );
  });

  it("normalizes configuration update errors", async () => {
    putMock.mockResolvedValue({ data: { success: false, message: "Invalid config" } });
    await expect(updateCdcSourceConnector("source-one", {})).rejects.toThrow("Invalid config");

    const responseError = { response: { data: { message: "Update service unavailable" } } };
    putMock.mockRejectedValue(responseError);
    await expect(updateCdcSinkConnector("sink-one", {})).rejects.toMatchObject({
      message: "Update service unavailable",
      cause: responseError,
    });
  });

  it("executes pause, resume, restart, and delete actions", async () => {
    const response = { success: true, message: "ok" };
    requestMock.mockResolvedValue({ data: response });
    const payload = { name: "source one", connectUrl: "http://connect" };

    await expect(pauseCdcConnector(payload)).resolves.toBe(response);
    await expect(resumeCdcConnector(payload)).resolves.toBe(response);
    await expect(restartCdcConnector(payload)).resolves.toBe(response);
    await expect(deleteCdcConnector(payload)).resolves.toBe(response);

    expect(requestMock).toHaveBeenNthCalledWith(1, {
      method: "put",
      url: "/cdc/api/connectors/source%20one/pause",
      params: { connect_url: "http://connect" },
    });
    expect(requestMock).toHaveBeenNthCalledWith(2, {
      method: "put",
      url: "/cdc/api/connectors/source%20one/resume",
      params: { connect_url: "http://connect" },
    });
    expect(requestMock).toHaveBeenNthCalledWith(3, {
      method: "post",
      url: "/cdc/api/connectors/source%20one/restart",
      params: { connect_url: "http://connect" },
    });
    expect(requestMock).toHaveBeenNthCalledWith(4, {
      method: "delete",
      url: "/cdc/api/connectors/source%20one",
      params: { connect_url: "http://connect" },
    });
  });

  it("normalizes connector action failures", async () => {
    requestMock.mockResolvedValue({ data: { success: false, message: "Cannot pause" } });
    await expect(pauseCdcConnector({ name: "source-one", connectUrl: "" })).rejects.toThrow(
      "Cannot pause"
    );

    const responseError = { response: { data: { error: { message: "Delete failed" } } } };
    requestMock.mockRejectedValue(responseError);
    await expect(deleteCdcConnector({ name: "source-one", connectUrl: "" })).rejects.toMatchObject({
      message: "Delete failed",
      cause: responseError,
    });
  });

  it("gets connector status with optional connect URL and rejects invalid responses", async () => {
    const response = {
      success: true,
      data: {
        name: "source-one",
        connector: { state: "RUNNING" },
        tasks: [],
      },
    };
    getMock.mockResolvedValueOnce({ data: response });
    await expect(
      getCdcConnectorStatus({ name: "source one", connectUrl: "http://connect" })
    ).resolves.toBe(response);
    expect(getMock).toHaveBeenCalledWith("/cdc/api/connectors/source%20one/status", {
      params: { connect_url: "http://connect" },
    });

    getMock.mockResolvedValueOnce({ data: { success: true, data: response.data } });
    await expect(getCdcConnectorStatus({ name: "source-two" })).resolves.toMatchObject({
      success: true,
    });
    expect(getMock).toHaveBeenLastCalledWith("/cdc/api/connectors/source-two/status", {
      params: undefined,
    });

    getMock.mockResolvedValueOnce({
      data: { success: false, error: { message: "Status failed" } },
    });
    await expect(getCdcConnectorStatus({ name: "source-three" })).rejects.toThrow("Status failed");

    getMock.mockResolvedValueOnce({ data: { success: true, data: null } });
    await expect(getCdcConnectorStatus({ name: "source-four" })).rejects.toThrow(
      "Failed to get connector status"
    );
  });

  it("gets connector lineage details", async () => {
    const response = {
      success: true,
      data: {
        connectorName: "source-one",
        type: "SOURCE",
        status: "RUNNING",
        nodes: [],
        edges: [],
      },
    };
    getMock.mockResolvedValue({ data: response });

    await expect(
      getCdcConnectorDetails({ connector: "source-one", connectUrl: "http://connect" })
    ).resolves.toBe(response);
    expect(getMock).toHaveBeenCalledWith("/cdc/api/lineage/connector-details", {
      params: { connector: "source-one", connect_url: "http://connect" },
    });
  });
});
