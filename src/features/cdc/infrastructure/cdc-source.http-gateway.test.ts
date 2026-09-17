import { describe, expect, it, vi } from "vitest";

import { createCdcSourceHttpGateway } from "./cdc-source.http-gateway";

describe("CDC source HTTP gateway", () => {
  it("loads and maps nested and flat edit configuration contracts", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            name: "orders-source",
            config: {
              "connector.class": "io.debezium.connector.mysql.MySqlConnector",
              "database.password": "stored-secret",
            },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: { "connector.class": "io.debezium.connector.postgresql.PostgresConnector" },
        },
      });
    const gateway = createCdcSourceHttpGateway({ get, post: vi.fn(), put: vi.fn() });

    await expect(gateway.loadDraft("orders source")).resolves.toMatchObject({
      name: "orders-source",
      databaseType: "MYSQL",
      settings: { "connector.class": "io.debezium.connector.mysql.MySqlConnector" },
      retainedPassword: "stored-secret",
    });
    await expect(gateway.loadDraft("postgres-source")).resolves.toMatchObject({
      name: "postgres-source",
      databaseType: "POSTGRESQL",
      settings: { "publication.autocreate.mode": "filtered" },
    });
    expect(get).toHaveBeenNthCalledWith(1, "/cdc/api/connectors/orders%20source/config", {
      params: {},
      signal: undefined,
    });
  });

  it("checks the selected PostgreSQL availability capability", async () => {
    const get = vi.fn().mockResolvedValue({ data: { success: true, data: false } });
    const gateway = createCdcSourceHttpGateway({ get, post: vi.fn(), put: vi.fn() });
    const controller = new AbortController();

    await expect(
      gateway.checkAvailability({
        kind: "publication",
        name: "dbz_publication",
        signal: controller.signal,
      })
    ).resolves.toBe(false);
    expect(get).toHaveBeenCalledWith("/cdc/api/connectors/publication-availability", {
      params: { name: "dbz_publication" },
      signal: controller.signal,
    });
  });

  it("maps typed create and update commands to their wire contracts", async () => {
    const post = vi.fn().mockResolvedValue({ data: { success: true, data: {} } });
    const put = vi.fn().mockResolvedValue({ data: { success: true, data: {} } });
    const gateway = createCdcSourceHttpGateway({ get: vi.fn(), post, put });
    const base = {
      name: "orders-source",
      databaseType: "POSTGRESQL" as const,
      settings: { "tasks.max": "1", "database.sslmode": "disable" },
    };

    await gateway.save({ ...base, mode: "create" });
    await gateway.save({ ...base, mode: "update" });

    const payload = {
      name: "orders-source",
      config: {
        "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
        "tasks.max": "1",
        "database.sslmode": "disable",
        "publication.autocreate.mode": "filtered",
      },
    };
    expect(post).toHaveBeenCalledWith("/cdc/api/connectors/source", payload, {
      signal: undefined,
    });
    expect(put).toHaveBeenCalledWith("/cdc/api/connectors/source/orders-source/config", payload, {
      signal: undefined,
    });
  });

  it("rejects malformed responses and sanitizes transport failures", async () => {
    const malformed = createCdcSourceHttpGateway({
      get: vi.fn().mockResolvedValue({ data: { success: true, data: { config: { port: 5432 } } } }),
      post: vi.fn(),
      put: vi.fn(),
    });
    await expect(malformed.loadDraft("orders-source")).rejects.toMatchObject({
      kind: "contract",
    });

    const failed = createCdcSourceHttpGateway({
      get: vi.fn(),
      post: vi.fn().mockRejectedValue(new Error("socket and credential detail")),
      put: vi.fn(),
    });
    await expect(
      failed.save({
        mode: "create",
        name: "orders-source",
        databaseType: "MYSQL",
        settings: {},
      })
    ).rejects.toMatchObject({
      kind: "transient",
      message: "CDC source request failed.",
    });
  });

  it("classifies an unsuccessful availability response as rejected", async () => {
    const gateway = createCdcSourceHttpGateway({
      get: vi.fn().mockResolvedValue({ data: { success: false, error: { message: "detail" } } }),
      post: vi.fn(),
      put: vi.fn(),
    });

    await expect(
      gateway.checkAvailability({ kind: "slot", name: "orders_slot" })
    ).rejects.toMatchObject({ kind: "rejected", message: "CDC source request was rejected." });
  });
});
