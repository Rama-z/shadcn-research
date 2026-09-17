export const CDC_SSL_FILE_EXTENSIONS = [
  ".jks",
  ".p12",
  ".pfx",
  ".pem",
  ".crt",
  ".cer",
  ".key",
] as const;

export const CDC_SSL_MAX_FILE_SIZE_BYTES = 1024 * 1024;

export const CDC_SSL_UPLOAD_TARGETS = [
  "CLICKHOUSE",
  "POSTGRESQL",
  "MYSQL",
  "MARIADB",
  "SQLSERVER",
  "ORACLE",
  "KAFKA_SOURCE",
  "KAFKA_TARGET",
] as const;

export type CdcSslUploadTarget = (typeof CDC_SSL_UPLOAD_TARGETS)[number];
export type CdcSslField = "sslRootCert" | "sslCert" | "sslKey";

export type CdcSslUploadValidation =
  | { readonly valid: true }
  | {
      readonly valid: false;
      readonly reason: "size" | "extension" | "target";
      readonly message: string;
    };

export function validateCdcSslUpload(input: {
  readonly fileName: string;
  readonly fileSize: number;
  readonly target: string;
}): CdcSslUploadValidation {
  if (!CDC_SSL_UPLOAD_TARGETS.some((target) => target === input.target)) {
    return { valid: false, reason: "target", message: "Unsupported SSL upload target." };
  }

  if (input.fileSize > CDC_SSL_MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      reason: "size",
      message: "SSL file must be 1MB or smaller.",
    };
  }

  const fileName = input.fileName.toLowerCase();
  if (!CDC_SSL_FILE_EXTENSIONS.some((extension) => fileName.endsWith(extension))) {
    return {
      valid: false,
      reason: "extension",
      message: `Unsupported SSL file format. Use ${CDC_SSL_FILE_EXTENSIONS.join(", ")}.`,
    };
  }

  return { valid: true };
}
