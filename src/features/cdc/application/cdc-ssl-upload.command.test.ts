import { describe, expect, it, vi } from "vitest";

import { createCdcSslUploadCommand } from "./cdc-ssl-upload.command";

describe("CDC SSL upload command", () => {
  it("validates before delegating and preserves cancellation", async () => {
    const upload = vi.fn().mockResolvedValue("/data/ssl/client.crt");
    const command = createCdcSslUploadCommand({ upload });
    const file = new File(["certificate"], "client.crt");
    const controller = new AbortController();

    await expect(
      command.upload({ file, target: "POSTGRESQL", signal: controller.signal })
    ).resolves.toBe("/data/ssl/client.crt");
    expect(upload).toHaveBeenCalledWith({
      file,
      target: "POSTGRESQL",
      signal: controller.signal,
    });
  });

  it("rejects invalid files without invoking the gateway", async () => {
    const upload = vi.fn();
    const command = createCdcSslUploadCommand({ upload });

    await expect(
      command.upload({ file: new File(["text"], "client.txt"), target: "POSTGRESQL" })
    ).rejects.toMatchObject({
      kind: "validation",
      message: "Unsupported SSL file format. Use .jks, .p12, .pfx, .pem, .crt, .cer, .key.",
    });
    expect(upload).not.toHaveBeenCalled();
  });
});
