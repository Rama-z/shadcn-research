import type { CdcSslUploadTarget } from "../domain/cdc-ssl-upload";

export interface CdcSslUploadRequest {
  readonly file: File;
  readonly target: CdcSslUploadTarget;
  readonly signal?: AbortSignal;
}

export interface CdcSslUploadGateway {
  upload(request: CdcSslUploadRequest): Promise<string>;
}
