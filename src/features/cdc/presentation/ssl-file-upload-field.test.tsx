import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SslFileUploadField } from "./ssl-file-upload-field";
import type { SslFileUploadHandler } from "./ssl-file-upload-field";

describe("SslFileUploadField", () => {
  it("uses the domain policy before invoking upload", () => {
    const onUploadSslFile = vi.fn();
    render(
      <SslFileUploadField
        field="sslCert"
        label="Upload certificate"
        path=""
        target="POSTGRESQL"
        onUploadSslFile={onUploadSslFile}
      />
    );

    fireEvent.change(screen.getByLabelText("Upload certificate upload input"), {
      target: { files: [new File(["plain"], "client.txt")] },
    });

    expect(onUploadSslFile).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Unsupported SSL file format");
  });

  it("passes an AbortSignal and cancels an in-flight upload on unmount", async () => {
    const onUploadSslFile = vi.fn<SslFileUploadHandler>(
      () => new Promise<string | undefined>(() => undefined)
    );
    const view = render(
      <SslFileUploadField
        field="sslCert"
        label="Upload certificate"
        path=""
        target="POSTGRESQL"
        onUploadSslFile={onUploadSslFile}
      />
    );
    const file = new File(["certificate"], "client.crt");

    fireEvent.change(screen.getByLabelText("Upload certificate upload input"), {
      target: { files: [file] },
    });
    await waitFor(() => expect(onUploadSslFile).toHaveBeenCalledOnce());
    const signal = onUploadSslFile.mock.calls[0]?.[2];
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(false);

    view.unmount();
    expect(signal?.aborted).toBe(true);
  });
});
