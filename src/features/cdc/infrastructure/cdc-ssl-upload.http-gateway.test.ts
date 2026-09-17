import { describe, expect, it, vi } from "vitest";

import { createCdcSslUploadHttpGateway } from "./cdc-ssl-upload.http-gateway";

describe("CDC SSL upload HTTP gateway", () => {
  it("sends the multipart contract with its AbortSignal", async () => {
    const post = vi.fn().mockResolvedValue({
      data: { success: true, data: { path: " /data/ssl/client.crt " } },
    });
    const gateway = createCdcSslUploadHttpGateway({ post });
    const file = new File(["certificate"], "client.crt");
    const controller = new AbortController();

    await expect(
      gateway.upload({ file, target: "POSTGRESQL", signal: controller.signal })
    ).resolves.toBe("/data/ssl/client.crt");

    const [endpoint, body, options] = post.mock.calls[0] as [
      string,
      FormData,
      { headers: Record<string, string>; signal: AbortSignal },
    ];
    expect(endpoint).toBe("/cdc/api/ssl/upload");
    expect(body.get("file")).toBe(file);
    expect(body.get("target")).toBe("POSTGRESQL");
    expect(options).toEqual({
      headers: { "Content-Type": "multipart/form-data" },
      signal: controller.signal,
    });
  });

  it.each([
    { payload: { success: false, error: { message: "secret detail" } }, kind: "rejected" },
    { payload: { success: true, data: { path: " " } }, kind: "contract" },
    { payload: { success: "yes", data: null }, kind: "contract" },
  ])("maps unsuccessful and malformed envelopes to $kind", async ({ payload, kind }) => {
    const gateway = createCdcSslUploadHttpGateway({
      post: vi.fn().mockResolvedValue({ data: payload }),
    });

    await expect(
      gateway.upload({ file: new File(["certificate"], "client.crt"), target: "POSTGRESQL" })
    ).rejects.toMatchObject({ kind });
  });

  it("distinguishes cancellation, forbidden, and transport failures", async () => {
    const file = new File(["certificate"], "client.crt");
    const cancelled = Object.assign(new Error("cancel detail"), { code: "ERR_CANCELED" });
    const forbidden = Object.assign(new Error("secret detail"), {
      isAxiosError: true,
      response: { status: 403 },
      toJSON: () => ({}),
    });

    for (const [error, kind] of [
      [cancelled, "cancelled"],
      [forbidden, "forbidden"],
      [new Error("socket detail"), "transient"],
    ] as const) {
      const gateway = createCdcSslUploadHttpGateway({ post: vi.fn().mockRejectedValue(error) });
      await expect(gateway.upload({ file, target: "POSTGRESQL" })).rejects.toMatchObject({ kind });
    }
  });
});
