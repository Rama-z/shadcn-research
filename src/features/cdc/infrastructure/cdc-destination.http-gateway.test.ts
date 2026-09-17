import { describe, expect, it, vi } from "vitest";

import { createCdcDatabaseDestinationHttpGateway } from "./cdc-destination.http-gateway";

describe("CDC database destination HTTP gateway", () => {
  it("maps create and update commands to sink endpoints", async () => {
    const get = vi.fn();
    const post = vi.fn().mockResolvedValue({ data: { success: true, data: {} } });
    const put = vi.fn().mockResolvedValue({ data: { success: true, data: {} } });
    const gateway = createCdcDatabaseDestinationHttpGateway({ get, post, put });
    const command = {
      name: "orders-sink",
      databaseType: "POSTGRESQL" as const,
      settings: {
        "database.host": "pg.internal",
        "database.port": "5432",
        "database.name": "warehouse",
      },
    };

    await gateway.save({ ...command, mode: "create" });
    await gateway.save({ ...command, mode: "update" });

    const payload = expect.objectContaining({
      name: "orders-sink",
      config: expect.objectContaining({
        "connection.url": "jdbc:postgresql://pg.internal:5432/warehouse",
      }),
    });
    expect(post).toHaveBeenCalledWith("/cdc/api/connectors/sink", payload, {
      signal: undefined,
    });
    expect(put).toHaveBeenCalledWith("/cdc/api/connectors/sink/orders-sink/config", payload, {
      signal: undefined,
    });
  });

  it("rejects malformed envelopes and sanitizes transport failures", async () => {
    const malformed = createCdcDatabaseDestinationHttpGateway({
      get: vi.fn(),
      post: vi.fn().mockResolvedValue({ data: { success: "yes" } }),
      put: vi.fn(),
    });
    await expect(
      malformed.save({
        mode: "create",
        name: "orders-sink",
        databaseType: "MYSQL",
        settings: {},
      })
    ).rejects.toMatchObject({ kind: "contract" });

    const failed = createCdcDatabaseDestinationHttpGateway({
      get: vi.fn(),
      post: vi.fn().mockRejectedValue(new Error("credential and socket detail")),
      put: vi.fn(),
    });
    await expect(
      failed.save({
        mode: "create",
        name: "orders-sink",
        databaseType: "MYSQL",
        settings: {},
      })
    ).rejects.toMatchObject({
      kind: "transient",
      message: "CDC database destination request failed.",
    });
  });

  it("loads and maps database and Kafka edit drafts", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            name: "orders-sink",
            config: {
              "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
              "connection.url": "jdbc:postgresql://pg.internal:5432/warehouse",
              "connection.password": "stored-secret",
            },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
            topics: "orders",
          },
        },
      });
    const gateway = createCdcDatabaseDestinationHttpGateway({
      get,
      post: vi.fn(),
      put: vi.fn(),
    });

    await expect(gateway.loadDraft("orders sink")).resolves.toMatchObject({
      kind: "database",
      name: "orders-sink",
      retainedPassword: "stored-secret",
      settings: expect.not.objectContaining({ "connection.password": expect.anything() }),
    });
    await expect(gateway.loadDraft("mirror-sink")).resolves.toEqual({
      kind: "kafka",
      name: "mirror-sink",
      settings: expect.objectContaining({
        "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
        topics: "orders",
      }),
      retainedSecrets: {},
    });
    expect(get).toHaveBeenNthCalledWith(1, "/cdc/api/connectors/orders%20sink/config", {
      signal: undefined,
    });
  });
});
