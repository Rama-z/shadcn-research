import axios from "axios";

import { CdcSslUploadFailure } from "../application/cdc-ssl-upload.command";
import type { CdcSslUploadGateway } from "../application/cdc-ssl-upload.gateway";
import { cdcSslUploadEnvelopeSchema } from "./cdc-ssl-upload.dto";

export interface CdcSslUploadHttpClient {
  post(
    url: string,
    body: FormData,
    options: { headers: Record<string, string>; signal?: AbortSignal }
  ): Promise<{ data: unknown }>;
}

export function createCdcSslUploadHttpGateway(
  httpClient: CdcSslUploadHttpClient
): CdcSslUploadGateway {
  return {
    async upload({ file, target, signal }) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target", target);

      try {
        const response = await httpClient.post("/cdc/api/ssl/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          signal,
        });
        const result = cdcSslUploadEnvelopeSchema.safeParse(response.data);

        if (!result.success) {
          throw new CdcSslUploadFailure(
            "contract",
            "CDC SSL upload response did not match the expected contract.",
            { cause: result.error }
          );
        }

        if (result.data.success === false) {
          throw new CdcSslUploadFailure("rejected", "SSL file upload was rejected.");
        }

        const path = result.data.data?.path?.trim();
        if (!path) {
          throw new CdcSslUploadFailure(
            "contract",
            "CDC SSL upload response did not include a file path."
          );
        }

        return path;
      } catch (error) {
        if (error instanceof CdcSslUploadFailure) throw error;
        throw toCdcSslUploadFailure(error, signal);
      }
    },
  };
}

function toCdcSslUploadFailure(error: unknown, signal?: AbortSignal) {
  if (
    signal?.aborted ||
    axios.isCancel(error) ||
    (error instanceof Error && "code" in error && error.code === "ERR_CANCELED")
  ) {
    return new CdcSslUploadFailure("cancelled", "SSL file upload was cancelled.", {
      cause: error,
    });
  }

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new CdcSslUploadFailure("forbidden", "SSL file upload was forbidden.", {
      cause: error,
    });
  }

  return new CdcSslUploadFailure("transient", "SSL file upload request failed.", {
    cause: error,
  });
}
