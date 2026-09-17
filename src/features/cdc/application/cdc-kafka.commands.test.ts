import { describe, expect, it, vi } from "vitest";

import { CdcKafkaFailure, createCdcKafkaCommands } from "./cdc-kafka.commands";

const command = {
  mode: "create" as const,
  name: " mirror-one ",
  settings: {},
  secretIntents: {
    "target.cluster.sasl.password": { kind: "unchanged" as const },
    "target.cluster.ssl.truststore.password": { kind: "unchanged" as const },
    "target.cluster.ssl.keystore.password": { kind: "unchanged" as const },
    "target.cluster.ssl.key.password": { kind: "unchanged" as const },
  },
};

describe("CDC Kafka command", () => {
  it("retries transient reads until the created connector appears", async () => {
    const gateway = {
      save: vi.fn().mockResolvedValue(undefined),
      hasDestination: vi
        .fn()
        .mockRejectedValueOnce(new CdcKafkaFailure("transient", "Temporary failure"))
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true),
    };
    const delay = vi.fn().mockResolvedValue(undefined);
    await createCdcKafkaCommands(gateway, delay).save(command);
    expect(gateway.save).toHaveBeenCalledWith({ ...command, name: "mirror-one" }, undefined);
    expect(gateway.hasDestination).toHaveBeenCalledTimes(3);
    expect(delay).toHaveBeenCalledTimes(2);
  });

  it("times out after 60 checks and stops immediately on forbidden failure", async () => {
    const gateway = {
      save: vi.fn().mockResolvedValue(undefined),
      hasDestination: vi.fn().mockResolvedValue(false),
    };
    const delay = vi.fn().mockResolvedValue(undefined);
    await expect(createCdcKafkaCommands(gateway, delay).save(command)).rejects.toMatchObject({
      kind: "timeout",
    });
    expect(gateway.hasDestination).toHaveBeenCalledTimes(60);
    expect(delay).toHaveBeenCalledTimes(59);

    gateway.hasDestination.mockRejectedValueOnce(new CdcKafkaFailure("forbidden", "Forbidden"));
    await expect(createCdcKafkaCommands(gateway, delay).save(command)).rejects.toMatchObject({
      kind: "forbidden",
    });
  });

  it("treats abort after save as stopped confirmation, not cancelled create", async () => {
    const controller = new AbortController();
    const gateway = {
      save: vi.fn().mockResolvedValue(undefined),
      hasDestination: vi.fn().mockImplementation(() => {
        controller.abort();
        return Promise.resolve(false);
      }),
    };
    await expect(
      createCdcKafkaCommands(gateway).save(command, controller.signal)
    ).rejects.toMatchObject({
      kind: "confirmation-cancelled",
    });
  });

  it("does not claim a request was cancelled when abort races with save", async () => {
    const controller = new AbortController();
    const gateway = {
      save: vi.fn().mockImplementation(() => {
        controller.abort();
        return Promise.reject(new Error("socket closed"));
      }),
      hasDestination: vi.fn(),
    };
    await expect(
      createCdcKafkaCommands(gateway).save(command, controller.signal)
    ).rejects.toMatchObject({
      kind: "confirmation-cancelled",
    });
    expect(gateway.hasDestination).not.toHaveBeenCalled();
  });
});
