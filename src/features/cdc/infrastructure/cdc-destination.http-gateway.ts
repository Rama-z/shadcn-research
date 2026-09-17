import axios from "axios";

import { CdcDatabaseDestinationFailure } from "../application/cdc-destination.commands";
import type { CdcDatabaseDestinationGateway } from "../application/cdc-destination.gateway";
import {
  cdcDatabaseDestinationSaveEnvelopeSchema,
  cdcDestinationConfigEnvelopeSchema,
} from "./cdc-destination.dto";
import {
  mapCdcDatabaseDestinationSaveRequest,
  mapCdcDestinationDraft,
} from "./cdc-destination.mapper";

interface RequestOptions {
  readonly signal?: AbortSignal;
}

export interface CdcDatabaseDestinationHttpClient {
  get(url: string, options: RequestOptions): Promise<{ data: unknown }>;
  post(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
  put(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
}

export function createCdcDatabaseDestinationHttpGateway(
  httpClient: CdcDatabaseDestinationHttpClient
): CdcDatabaseDestinationGateway {
  return {
    async loadDraft(name, signal) {
      try {
        const response = await httpClient.get(
          `/cdc/api/connectors/${encodeURIComponent(name)}/config`,
          { signal }
        );
        const result = cdcDestinationConfigEnvelopeSchema.safeParse(response.data);
        if (!result.success) {
          throw new CdcDatabaseDestinationFailure(
            "contract",
            "CDC destination configuration did not match the expected contract.",
            { cause: result.error }
          );
        }
        if (result.data.success === false) {
          throw new CdcDatabaseDestinationFailure(
            "rejected",
            result.data.error?.message ||
              result.data.message ||
              "CDC destination configuration request was rejected."
          );
        }

        const data = result.data.data;
        const config = isNestedDestinationConfig(data) ? data.config : (data ?? {});
        const draftName = isNestedDestinationConfig(data) ? data.name : data?.name;
        return mapCdcDestinationDraft(name, { name: draftName, config });
      } catch (error) {
        throw toDestinationFailure(error);
      }
    },
    async save(command, signal) {
      const payload = mapCdcDatabaseDestinationSaveRequest(command);
      const endpoint =
        command.mode === "create"
          ? "/cdc/api/connectors/sink"
          : `/cdc/api/connectors/sink/${encodeURIComponent(payload.name)}/config`;

      try {
        const response =
          command.mode === "create"
            ? await httpClient.post(endpoint, payload, { signal })
            : await httpClient.put(endpoint, payload, { signal });
        const result = cdcDatabaseDestinationSaveEnvelopeSchema.safeParse(response.data);
        if (!result.success) {
          throw new CdcDatabaseDestinationFailure(
            "contract",
            "CDC database destination response did not match the expected contract.",
            { cause: result.error }
          );
        }
        if (result.data.success === false) {
          throw new CdcDatabaseDestinationFailure(
            "rejected",
            "CDC database destination request was rejected."
          );
        }
      } catch (error) {
        throw toDestinationFailure(error);
      }
    },
  };
}

function isNestedDestinationConfig(
  data: unknown
): data is { readonly name?: string; readonly config: Record<string, string> } {
  return (
    typeof data === "object" &&
    data !== null &&
    "config" in data &&
    typeof data.config === "object" &&
    data.config !== null
  );
}

function toDestinationFailure(error: unknown) {
  if (error instanceof CdcDatabaseDestinationFailure) return error;
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new CdcDatabaseDestinationFailure(
      "forbidden",
      "CDC database destination request was forbidden.",
      { cause: error }
    );
  }
  return new CdcDatabaseDestinationFailure(
    "transient",
    "CDC database destination request failed.",
    { cause: error }
  );
}
