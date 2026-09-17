import { validateCdcSslUpload } from "../domain/cdc-ssl-upload";
import type { CdcSslUploadGateway, CdcSslUploadRequest } from "./cdc-ssl-upload.gateway";

export type CdcSslUploadFailureKind =
  "validation" | "cancelled" | "rejected" | "forbidden" | "transient" | "contract";

export class CdcSslUploadFailure extends Error {
  readonly kind: CdcSslUploadFailureKind;

  constructor(kind: CdcSslUploadFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CdcSslUploadFailure";
    this.kind = kind;
  }
}

export function createCdcSslUploadCommand(gateway: CdcSslUploadGateway) {
  return {
    async upload(request: CdcSslUploadRequest) {
      const validation = validateCdcSslUpload({
        fileName: request.file.name,
        fileSize: request.file.size,
        target: request.target,
      });

      if (!validation.valid) {
        throw new CdcSslUploadFailure("validation", validation.message);
      }

      return gateway.upload(request);
    },
  };
}
