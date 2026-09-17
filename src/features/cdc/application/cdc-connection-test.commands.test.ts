import { describe, expect, it, vi } from "vitest";

import {
  CdcConnectionTestFailure,
  createCdcConnectionTestCommands,
} from "./cdc-connection-test.commands";
import type { CdcConnectionTestGateway } from "./cdc-connection-test.gateway";

describe("CDC connection test commands", () => {
  const databaseInput = {
    databaseType: "POSTGRESQL",
    host: " db.internal ",
    port: "5432",
    databaseName: " orders ",
    username: " cdc ",
    password: "secret",
    ssl: true,
    sslMode: "verify-full",
    sslRootCert: "/ssl/root.crt",
    sslCert: "/ssl/client.crt",
    sslKey: "/ssl/client.key",
  };

  it("validates and normalizes a database test before crossing the gateway seam", async () => {
    const gateway: CdcConnectionTestGateway = {
      testDatabase: vi.fn().mockResolvedValue(undefined),
      testConfiguredKafkaService: vi.fn(),
    };
    const commands = createCdcConnectionTestCommands(gateway);

    await commands.testDatabase(databaseInput);

    expect(gateway.testDatabase).toHaveBeenCalledWith({
      type: "POSTGRESQL",
      host: "db.internal",
      port: 5432,
      databaseName: "orders",
      username: "cdc",
      password: "secret",
      ssl: true,
      sslMode: "verify-full",
      sslRootCert: "/ssl/root.crt",
      sslCert: "/ssl/client.crt",
      sslKey: "/ssl/client.key",
    });
  });

  it.each(["", "not-a-number", "0", "65536"])("rejects invalid port %s", async (port) => {
    const gateway: CdcConnectionTestGateway = {
      testDatabase: vi.fn(),
      testConfiguredKafkaService: vi.fn(),
    };
    const commands = createCdcConnectionTestCommands(gateway);

    await expect(commands.testDatabase({ ...databaseInput, port })).rejects.toEqual(
      new CdcConnectionTestFailure("validation", "Database port must be between 1 and 65535.")
    );
    expect(gateway.testDatabase).not.toHaveBeenCalled();
  });

  it("names the payload-free Kafka capability as a configured service test", async () => {
    const gateway: CdcConnectionTestGateway = {
      testDatabase: vi.fn(),
      testConfiguredKafkaService: vi.fn().mockResolvedValue(undefined),
    };
    const commands = createCdcConnectionTestCommands(gateway);

    await commands.testConfiguredKafkaService();

    expect(gateway.testConfiguredKafkaService).toHaveBeenCalledOnce();
  });
});
