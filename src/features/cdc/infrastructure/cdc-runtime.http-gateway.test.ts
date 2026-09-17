import { describe, expect, it, vi } from "vitest";

import { createCdcRuntimeHttpGateway } from "./cdc-runtime.http-gateway";

const statusEnvelope = {
  success: true,
  data: {
    name: "source-one",
    connector: {
      state: "FAILED",
      worker_id: "worker-1",
      version: "3.8.0",
      trace: "connector trace",
    },
    tasks: [
      {
        id: 0,
        state: "UNASSIGNED",
        worker_id: null,
        version: null,
        trace: "task trace",
      },
    ],
    type: "source",
  },
};

describe("CDC runtime HTTP gateway", () => {
  it("maps raw connector and task states into the runtime model", async () => {
    const get = vi.fn().mockResolvedValue({ data: statusEnvelope });
    const gateway = createCdcRuntimeHttpGateway({ get, request: vi.fn() });

    await expect(
      gateway.getStatus({ name: " source-one ", connectUrl: " http://connect:8083 " })
    ).resolves.toEqual({
      name: "source-one",
      rawState: "FAILED",
      state: "failed",
      workerId: "worker-1",
      version: "3.8.0",
      trace: "connector trace",
      type: "source",
      tasks: [
        {
          id: "0",
          rawState: "UNASSIGNED",
          state: "unassigned",
          workerId: null,
          version: null,
          trace: "task trace",
        },
      ],
    });
    expect(get).toHaveBeenCalledWith("/cdc/api/connectors/source-one/status", {
      params: { connect_url: "http://connect:8083" },
    });
  });

  it.each([
    ["pause", "put", "/cdc/api/connectors/source%20one/pause"],
    ["resume", "put", "/cdc/api/connectors/source%20one/resume"],
    ["restart", "post", "/cdc/api/connectors/source%20one/restart"],
    ["delete", "delete", "/cdc/api/connectors/source%20one"],
  ] as const)("executes the %s command with its transport contract", async (action, method, url) => {
    const request = vi.fn().mockResolvedValue({ data: { success: true } });
    const gateway = createCdcRuntimeHttpGateway({ get: vi.fn(), request });

    await expect(
      gateway.execute({ action, target: { name: " source one ", connectUrl: "  " } })
    ).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith({ method, url, params: undefined });
  });

  it("rejects malformed status and unsuccessful command envelopes", async () => {
    const malformedStatusGateway = createCdcRuntimeHttpGateway({
      get: vi.fn().mockResolvedValue({ data: { success: true, data: { name: "source-one" } } }),
      request: vi.fn(),
    });
    await expect(malformedStatusGateway.getStatus({ name: "source-one" })).rejects.toMatchObject({
      kind: "contract",
      message: "CDC runtime response did not match the expected contract.",
    });

    const failedCommandGateway = createCdcRuntimeHttpGateway({
      get: vi.fn(),
      request: vi.fn().mockResolvedValue({ data: { success: false, message: "backend detail" } }),
    });
    await expect(
      failedCommandGateway.execute({ action: "pause", target: { name: "source-one" } })
    ).rejects.toMatchObject({
      kind: "transient",
      message: "CDC connector command failed.",
    });
  });

  it("maps forbidden, not-found, and transport failures without leaking backend details", async () => {
    const forbidden = Object.assign(new Error("backend secret"), {
      isAxiosError: true,
      response: { status: 403 },
      toJSON: () => ({}),
    });
    const notFound = Object.assign(new Error("backend secret"), {
      isAxiosError: true,
      response: { status: 404 },
      toJSON: () => ({}),
    });

    await expect(
      createCdcRuntimeHttpGateway({
        get: vi.fn().mockRejectedValue(forbidden),
        request: vi.fn(),
      }).getStatus({ name: "source-one" })
    ).rejects.toMatchObject({ kind: "forbidden", message: "CDC request was forbidden." });

    await expect(
      createCdcRuntimeHttpGateway({
        get: vi.fn().mockRejectedValue(notFound),
        request: vi.fn(),
      }).getStatus({ name: "source-one" })
    ).rejects.toMatchObject({ kind: "not-found", message: "CDC connector was not found." });

    await expect(
      createCdcRuntimeHttpGateway({
        get: vi.fn(),
        request: vi.fn().mockRejectedValue(new Error("socket details")),
      }).execute({ action: "delete", target: { name: "source-one" } })
    ).rejects.toMatchObject({ kind: "transient", message: "CDC request failed." });
  });
});
