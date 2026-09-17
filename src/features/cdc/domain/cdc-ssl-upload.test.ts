import { describe, expect, it } from "vitest";

import { CDC_SSL_MAX_FILE_SIZE_BYTES, validateCdcSslUpload } from "./cdc-ssl-upload";

describe("CDC SSL upload policy", () => {
  it.each([".jks", ".p12", ".pfx", ".pem", ".crt", ".cer", ".key"])(
    "accepts the existing %s upload format case-insensitively",
    (extension) => {
      expect(
        validateCdcSslUpload({
          fileName: `CLIENT${extension.toUpperCase()}`,
          fileSize: CDC_SSL_MAX_FILE_SIZE_BYTES,
          target: "CLICKHOUSE",
        })
      ).toEqual({ valid: true });
    }
  );

  it("rejects files larger than 1 MiB", () => {
    expect(
      validateCdcSslUpload({
        fileName: "client.crt",
        fileSize: CDC_SSL_MAX_FILE_SIZE_BYTES + 1,
        target: "POSTGRESQL",
      })
    ).toEqual({ valid: false, reason: "size", message: "SSL file must be 1MB or smaller." });
  });

  it("rejects unsupported formats and targets", () => {
    expect(
      validateCdcSslUpload({ fileName: "client.txt", fileSize: 12, target: "POSTGRESQL" })
    ).toMatchObject({ valid: false, reason: "extension" });
    expect(
      validateCdcSslUpload({ fileName: "client.crt", fileSize: 12, target: "UNKNOWN" })
    ).toEqual({
      valid: false,
      reason: "target",
      message: "Unsupported SSL upload target.",
    });
  });
});
