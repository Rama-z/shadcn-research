import { describe, expect, it, vi } from "vitest";

import { createCdcConnectionTestHttpGateway } from "./cdc-connection-test.http-gateway";

const databaseCommand = {
  type: "POSTGRESQL",
  host: "db.internal",
  port: 5432,
  databaseName: "orders",
  username: "cdc",
  password: "secret",
  ssl: true,
  sslMode: "verify-full",
};

describe("CDC connection test HTTP gateway", () => {
  it("tests a database using the typed command", async () => {
    const post = vi.fn().mockResolvedValue({
      data: { success: true, data: { connected: true } },
    });
    const gateway = createCdcConnectionTestHttpGateway({ post });

    await expect(gateway.testDatabase(databaseCommand)).resolves.toBeUndefined();
    expect(post).toHaveBeenCalledWith("/cdc/api/connect", databaseCommand);
  });

  it("preserves the payload-free configured Kafka service contract", async () => {
    const post = vi.fn().mockResolvedValue({
      data: { success: true, data: { connected: true } },
    });
    const gateway = createCdcConnectionTestHttpGateway({ post });

    await expect(gateway.testConfiguredKafkaService()).resolves.toBeUndefined();
    expect(post).toHaveBeenCalledWith("/cdc/api/kafka/test");
  });

  it.each([
    { payload: { success: true, data: { connected: false, error: "credential detail" } } },
    { payload: { success: false, message: "backend detail" } },
  ])("maps a rejected database test to a sanitized typed failure", async ({ payload }) => {
    const gateway = createCdcConnectionTestHttpGateway({
      post: vi.fn().mockResolvedValue({ data: payload }),
    });

    await expect(gateway.testDatabase(databaseCommand)).rejects.toMatchObject({
      kind: "rejected",
      message: "Database connection test was not successful.",
    });
  });

  it("rejects malformed envelopes as contract failures", async () => {
    const gateway = createCdcConnectionTestHttpGateway({
      post: vi.fn().mockResolvedValue({ data: { success: "yes", data: null } }),
    });

    await expect(gateway.testConfiguredKafkaService()).rejects.toMatchObject({
      kind: "contract",
      message: "CDC connection test response did not match the expected contract.",
    });
  });

  it("maps forbidden and transport failures without leaking raw messages", async () => {
    const forbidden = Object.assign(new Error("backend secret"), {
      isAxiosError: true,
      response: { status: 403 },
      toJSON: () => ({}),
    });
    await expect(
      createCdcConnectionTestHttpGateway({
        post: vi.fn().mockRejectedValue(forbidden),
      }).testDatabase(databaseCommand)
    ).rejects.toMatchObject({
      kind: "forbidden",
      message: "CDC connection test was forbidden.",
    });

    await expect(
      createCdcConnectionTestHttpGateway({
        post: vi.fn().mockRejectedValue(new Error("socket details")),
      }).testConfiguredKafkaService()
    ).rejects.toMatchObject({
      kind: "transient",
      message: "CDC connection test request failed.",
    });
  });
});
