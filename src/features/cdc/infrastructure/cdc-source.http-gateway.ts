import axios from "axios";

import { CdcSourceFailure } from "../application/cdc-source.commands";
import type { CdcSourceGateway } from "../application/cdc-source.gateway";
import {
  cdcSourceAvailabilityEnvelopeSchema,
  cdcSourceConfigEnvelopeSchema,
  cdcSourceSaveEnvelopeSchema,
} from "./cdc-source.dto";
import { mapCdcSourceDraft, mapCdcSourceSaveRequest } from "./cdc-source.mapper";

interface RequestOptions {
  readonly params?: Record<string, string>;
  readonly signal?: AbortSignal;
}

export interface CdcSourceHttpClient {
  get(url: string, options: RequestOptions): Promise<{ data: unknown }>;
  post(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
  put(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
}

export function createCdcSourceHttpGateway(httpClient: CdcSourceHttpClient): CdcSourceGateway {
  return {
    async loadDraft(name, signal) {
      try {
        const response = await httpClient.get(
          `/cdc/api/connectors/${encodeURIComponent(name)}/config`,
          { params: {}, signal }
        );
        const result = cdcSourceConfigEnvelopeSchema.safeParse(response.data);
        if (!result.success) throw contractFailure(result.error);
        if (result.data.success === false) throw rejectedFailure();

        const data = result.data.data;
        if (!data) return mapCdcSourceDraft(name, { config: {} });
        if ("config" in data && typeof data.config === "object") {
          return mapCdcSourceDraft(name, { name: data.name, config: data.config });
        }
        return mapCdcSourceDraft(name, { config: data as Record<string, string> });
      } catch (error) {
        throw toCdcSourceFailure(error);
      }
    },

    async checkAvailability({ kind, name, signal }) {
      try {
        const response = await httpClient.get(`/cdc/api/connectors/${kind}-availability`, {
          params: { name },
          signal,
        });
        const result = cdcSourceAvailabilityEnvelopeSchema.safeParse(response.data);
        if (!result.success) throw contractFailure(result.error);
        if (result.data.success === false) throw rejectedFailure();
        if (typeof result.data.data !== "boolean") throw contractFailure();
        return result.data.data;
      } catch (error) {
        throw toCdcSourceFailure(error);
      }
    },

    async save(command, signal) {
      const payload = mapCdcSourceSaveRequest(command);
      const endpoint =
        command.mode === "create"
          ? "/cdc/api/connectors/source"
          : `/cdc/api/connectors/source/${encodeURIComponent(payload.name)}/config`;

      try {
        const response =
          command.mode === "create"
            ? await httpClient.post(endpoint, payload, { signal })
            : await httpClient.put(endpoint, payload, { signal });
        const result = cdcSourceSaveEnvelopeSchema.safeParse(response.data);
        if (!result.success) throw contractFailure(result.error);
        if (result.data.success === false) throw rejectedFailure();
      } catch (error) {
        throw toCdcSourceFailure(error);
      }
    },
  };
}

function contractFailure(cause?: unknown) {
  return new CdcSourceFailure(
    "contract",
    "CDC source response did not match the expected contract.",
    { cause }
  );
}

function rejectedFailure() {
  return new CdcSourceFailure("rejected", "CDC source request was rejected.");
}

function toCdcSourceFailure(error: unknown) {
  if (error instanceof CdcSourceFailure) return error;
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new CdcSourceFailure("forbidden", "CDC source request was forbidden.", {
      cause: error,
    });
  }
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return new CdcSourceFailure("not-found", "CDC source connector was not found.", {
      cause: error,
    });
  }
  return new CdcSourceFailure("transient", "CDC source request failed.", { cause: error });
}
