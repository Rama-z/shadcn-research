import axios from "axios";
import { z } from "zod";

import { CdcKafkaFailure } from "../application/cdc-kafka.commands";
import type { CdcKafkaGateway } from "../application/cdc-kafka.gateway";
import { CdcReadFailure } from "../application/cdc-read.failure";
import { toConnectorRelationships } from "./cdc-read.mapper";
import { mapCdcKafkaSaveRequest } from "./cdc-kafka.mapper";

const saveEnvelopeSchema = z.object({ success: z.boolean().optional() });

interface RequestOptions {
  readonly params?: { readonly connect_url?: string };
  readonly signal?: AbortSignal;
}

export interface CdcKafkaHttpClient {
  get(
    url: string,
    options: { readonly params?: undefined; readonly signal?: AbortSignal }
  ): Promise<{ data: unknown }>;
  post(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
  put(url: string, body: unknown, options: RequestOptions): Promise<{ data: unknown }>;
}

export function createCdcKafkaHttpGateway(httpClient: CdcKafkaHttpClient): CdcKafkaGateway {
  return {
    async save(command, signal) {
      const payload = mapCdcKafkaSaveRequest(command);
      const endpoint =
        command.mode === "create"
          ? "/cdc/api/connectors/kafka"
          : `/cdc/api/connectors/kafka/${encodeURIComponent(payload.name)}/config`;
      const options = { params: { connect_url: command.connectUrl }, signal };
      try {
        const response =
          command.mode === "create"
            ? await httpClient.post(endpoint, payload, options)
            : await httpClient.put(endpoint, payload, options);
        const result = saveEnvelopeSchema.safeParse(response.data);
        if (!result.success)
          throw new CdcKafkaFailure(
            "contract",
            "CDC Kafka response did not match the expected contract.",
            { cause: result.error }
          );
        if (result.data.success === false)
          throw new CdcKafkaFailure("rejected", "CDC Kafka request was rejected.");
      } catch (error) {
        throw toKafkaFailure(error);
      }
    },
    async hasDestination(name, signal) {
      if (signal?.aborted) throw signal.reason;
      try {
        const response = await httpClient.get("/cdc/api/lineage/table", {
          params: undefined,
          signal,
        });
        const relationships = toConnectorRelationships(response.data);
        if (signal?.aborted) throw signal.reason;
        return relationships.some((item) => item.destination?.name.trim() === name);
      } catch (error) {
        if (signal?.aborted) throw signal.reason;
        if (error instanceof CdcReadFailure) {
          throw new CdcKafkaFailure(
            error.kind === "transient"
              ? "transient"
              : error.kind === "forbidden"
                ? "forbidden"
                : "contract",
            "CDC Kafka confirmation failed.",
            { cause: error }
          );
        }
        throw toKafkaFailure(error);
      }
    },
  };
}

function toKafkaFailure(error: unknown) {
  if (error instanceof CdcKafkaFailure) return error;
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new CdcKafkaFailure("forbidden", "CDC Kafka request was forbidden.", { cause: error });
  }
  return new CdcKafkaFailure("transient", "CDC Kafka request failed.", { cause: error });
}
