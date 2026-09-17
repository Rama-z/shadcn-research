import { describe, expect, it, vi } from "vitest";

import { getCdcKafkaSecretIntents } from "../domain/cdc-kafka";
import { createCdcKafkaHttpGateway } from "./cdc-kafka.http-gateway";

describe("CDC Kafka HTTP gateway", () => {
  const settings = { "target.cluster.security.protocol": "PLAINTEXT", topics: "orders" };
  const command = {
    mode: "create" as const,
    name: "mirror one",
    connectUrl: "http://connect.internal",
    settings,
    secretIntents: getCdcKafkaSecretIntents(settings),
  };

  it("maps create/update requests and checks exact destination identity", async () => {
    const post = vi.fn().mockResolvedValue({ data: { success: true } });
    const put = vi.fn().mockResolvedValue({ data: { success: true } });
    const get = vi.fn().mockResolvedValue({
      data: {
        success: true,
        data: [
          { sourceConnectorName: "source-one", destinationConnectorName: "other" },
          { sourceConnectorName: "source-one", destinationConnectorName: "mirror one" },
        ],
      },
    });
    const gateway = createCdcKafkaHttpGateway({ get, post, put });
    const signal = new AbortController().signal;

    await gateway.save(command, signal);
    await gateway.save({ ...command, mode: "update" }, signal);
    await expect(gateway.hasDestination("mirror one", signal)).resolves.toBe(true);
    expect(post).toHaveBeenCalledWith(
      "/cdc/api/connectors/kafka",
      expect.objectContaining({
        name: "mirror one",
        config: expect.objectContaining({ topics: "orders" }),
      }),
      { params: { connect_url: "http://connect.internal" }, signal }
    );
    expect(put).toHaveBeenCalledWith(
      "/cdc/api/connectors/kafka/mirror%20one/config",
      expect.any(Object),
      { params: { connect_url: "http://connect.internal" }, signal }
    );
    expect(get).toHaveBeenCalledWith("/cdc/api/lineage/table", { params: undefined, signal });
  });

  it("rejects malformed envelopes and sanitizes transport failures", async () => {
    const malformed = createCdcKafkaHttpGateway({
      get: vi.fn(),
      post: vi.fn().mockResolvedValue({ data: { success: "yes" } }),
      put: vi.fn(),
    });
    await expect(malformed.save(command)).rejects.toMatchObject({ kind: "contract" });

    const failed = createCdcKafkaHttpGateway({
      get: vi.fn(),
      post: vi.fn().mockRejectedValue(new Error("password secret")),
      put: vi.fn(),
    });
    await expect(failed.save(command)).rejects.toMatchObject({
      kind: "transient",
      message: "CDC Kafka request failed.",
    });
  });
});
