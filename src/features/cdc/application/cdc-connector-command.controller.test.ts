import { describe, expect, it, vi } from "vitest";

import type { CdcConnectorCommandGateway } from "./cdc-runtime.gateway";
import {
  CdcConnectorCommandRejected,
  createCdcConnectorCommandController,
} from "./cdc-connector-command.controller";

describe("CDC connector command controller", () => {
  it("executes a command that is valid for the confirmed runtime state", async () => {
    const gateway: CdcConnectorCommandGateway = { execute: vi.fn().mockResolvedValue(undefined) };
    const controller = createCdcConnectorCommandController(gateway);

    await controller.execute({
      action: "pause",
      rawState: "RUNNING",
      target: { name: "source-one" },
    });

    expect(gateway.execute).toHaveBeenCalledWith({
      action: "pause",
      target: { name: "source-one" },
    });
  });

  it("rejects a transition that is unavailable for the current state", async () => {
    const gateway: CdcConnectorCommandGateway = { execute: vi.fn() };
    const controller = createCdcConnectorCommandController(gateway);

    await expect(
      controller.execute({
        action: "resume",
        rawState: "FAILED",
        target: { name: "source-one" },
      })
    ).rejects.toEqual(
      new CdcConnectorCommandRejected(
        "resume",
        "failed",
        "Connector cannot resume while its runtime state is failed."
      )
    );
    expect(gateway.execute).not.toHaveBeenCalled();
  });

  it("allows delete independently of the transition state", async () => {
    const gateway: CdcConnectorCommandGateway = { execute: vi.fn().mockResolvedValue(undefined) };
    const controller = createCdcConnectorCommandController(gateway);

    await controller.execute({
      action: "delete",
      rawState: "UNKNOWN_BACKEND_STATE",
      target: { name: "source-one" },
    });

    expect(gateway.execute).toHaveBeenCalledOnce();
  });
});
