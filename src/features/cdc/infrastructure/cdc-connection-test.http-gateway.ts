import axios from "axios";

import {
  CdcConnectionTestFailure,
} from "../application/cdc-connection-test.commands";
import type { CdcConnectionTestGateway } from "../application/cdc-connection-test.gateway";
import { connectionTestEnvelopeSchema } from "./cdc-connection-test.dto";

export interface CdcConnectionTestHttpClient {
  post(url: string, body?: unknown): Promise<{ data: unknown }>;
}

export function createCdcConnectionTestHttpGateway(
  httpClient: CdcConnectionTestHttpClient
): CdcConnectionTestGateway {
  return {
    async testDatabase(command) {
      try {
        const response = await httpClient.post("/cdc/api/connect", command);
        assertConnected(response.data, "Database");
      } catch (error) {
        throw toConnectionTestFailure(error);
      }
    },

    async testConfiguredKafkaService() {
      try {
        const response = await httpClient.post("/cdc/api/kafka/test");
        assertConnected(response.data, "Configured Kafka service");
      } catch (error) {
        throw toConnectionTestFailure(error);
      }
    },
  };
}

function assertConnected(payload: unknown, subject: "Database" | "Configured Kafka service") {
  const result = connectionTestEnvelopeSchema.safeParse(payload);
  if (!result.success) {
    throw new CdcConnectionTestFailure(
      "contract",
      "CDC connection test response did not match the expected contract.",
      { cause: result.error }
    );
  }

  if (result.data.success === false || result.data.data?.connected !== true) {
    throw new CdcConnectionTestFailure(
      "rejected",
      `${subject} connection test was not successful.`
    );
  }
}

function toConnectionTestFailure(error: unknown) {
  if (error instanceof CdcConnectionTestFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new CdcConnectionTestFailure("forbidden", "CDC connection test was forbidden.", {
      cause: error,
    });
  }

  return new CdcConnectionTestFailure(
    "transient",
    "CDC connection test request failed.",
    { cause: error }
  );
}
