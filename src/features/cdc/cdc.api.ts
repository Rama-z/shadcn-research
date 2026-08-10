import { axiosInstance } from "@/lib/axios";

import type {
  TCdcConnectionTestPayload,
  TCdcConnectionTestResponse,
  TCdcConnectorsResponse,
  TCdcConnectorsTableResponse,
  TCdcConnectorMetadata,
  TCdcConnectorDetailsParams,
  TCdcConnectorDetailsResponse,
  TCdcConnectorActionPayload,
  TCdcConnectorActionResponse,
  TCdcSinkConnectorPayload,
  TCdcSourceConnectorPayload,
  TCdcKafkaConnectorPayload,
  TCdcConnectorCreateResponse,
  TCdcConnectorConfigParams,
  TCdcConnectorConfigResponse,
  TCdcConnectorConfig,
  TCdcConnectorStatusParams,
  TCdcConnectorStatusResponse,
  TCdcAvailabilityResponse,
  TCdcSslUploadResponse,
  TCdcSslUploadTarget,
} from "./cdc.types";

export async function getCdcConnectors(): Promise<TCdcConnectorsTableResponse> {
  const response = await axiosInstance.get<TCdcConnectorsResponse>("/cdc/api/lineage/table", {
    params: undefined,
  });

  const connectorData = response.data.data ?? [];

  return {
    data: {
      content: connectorData.map(mapConnectorToTableRow),
      totalPages: 1,
      totalElements: connectorData.length,
    },
    status: response.data.success ? "success" : "error",
    message: response.data.error?.message ?? "",
  };
}

export async function checkCdcSlotAvailability(name: string, connectUrl = "") {
  return checkCdcNameAvailability(
    "/cdc/api/connectors/slot-availability",
    name,
    connectUrl,
    "slot"
  );
}

export async function checkCdcPublicationAvailability(name: string, connectUrl = "") {
  return checkCdcNameAvailability(
    "/cdc/api/connectors/publication-availability",
    name,
    connectUrl,
    "publication"
  );
}

export async function uploadCdcSslFile(file: File, target: TCdcSslUploadTarget) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("target", target);

  try {
    const response = await axiosInstance.post<TCdcSslUploadResponse>(
      "/cdc/api/ssl/upload",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    const path = response.data.data?.path?.trim();

    if (response.data.success === false || !path) {
      throw new Error(
        response.data.error?.message || response.data.message || "Failed to upload SSL file"
      );
    }

    return path;
  } catch (error) {
    throw new Error(getCdcApiErrorMessage(error, "Failed to upload SSL file"), {
      cause: error,
    });
  }
}

export async function testCdcDatabaseConnection(payload: TCdcConnectionTestPayload) {
  const response = await axiosInstance.post<TCdcConnectionTestResponse>(
    "/cdc/api/connect",
    payload
  );

  if (response.data.success === false || response.data.data?.connected !== true) {
    throw new Error(
      response.data.data?.error ||
        response.data.error?.message ||
        response.data.message ||
        "Connection test did not confirm a successful database connection"
    );
  }

  return response.data;
}

export async function testCdcKafkaConnection() {
  const response = await axiosInstance.post<TCdcConnectionTestResponse>("/cdc/api/kafka/test");

  if (response.data.success === false || response.data.data?.connected !== true) {
    throw new Error(
      response.data.data?.error ||
        response.data.error?.message ||
        response.data.message ||
        "Connection test did not confirm a successful Kafka connection"
    );
  }

  return response.data;
}

async function checkCdcNameAvailability(
  endpoint: string,
  name: string,
  connectUrl: string,
  label: string
) {
  const response = await axiosInstance.get<TCdcAvailabilityResponse>(endpoint, {
    params: {
      name,
      ...(connectUrl ? { connect_url: connectUrl } : {}),
    },
  });

  if (response.data.success === false || typeof response.data.data !== "boolean") {
    throw new Error(
      response.data.error?.message ||
        response.data.message ||
        `Failed to check ${label} availability`
    );
  }

  return response.data.data;
}

export async function createCdcSinkConnector(payload: TCdcSinkConnectorPayload) {
  return createCdcConnector("/cdc/api/connectors/sink", payload, "Failed to create sink connector");
}

export async function createCdcSourceConnector(payload: TCdcSourceConnectorPayload) {
  return createCdcConnector(
    "/cdc/api/connectors/source",
    payload,
    "Failed to create source connector"
  );
}

export async function createCdcKafkaConnector(payload: TCdcKafkaConnectorPayload) {
  const { connectUrl, ...connectorPayload } = payload;

  return createCdcConnector(
    "/cdc/api/connectors/kafka",
    connectorPayload,
    "Failed to create Kafka destination connector",
    connectUrl
  );
}

export async function getCdcConnectorConfig({
  name,
  connectUrl,
}: TCdcConnectorConfigParams): Promise<TCdcConnectorConfig> {
  const response = await axiosInstance.get<TCdcConnectorConfigResponse>(
    `/cdc/api/connectors/${encodeURIComponent(name)}/config`,
    { params: { connect_url: connectUrl } }
  );

  if (response.data.success === false) {
    throw new Error(
      response.data.error?.message ||
        response.data.message ||
        "Failed to get connector configuration"
    );
  }

  const data = response.data.data;
  const config: Record<string, string> =
    data && "config" in data && typeof data.config === "object" && data.config !== null
      ? data.config
      : ((data as Record<string, string> | undefined) ?? {});
  const connectorName = data && "name" in data && typeof data.name === "string" ? data.name : name;

  return { name: connectorName || name, config: config ?? {} };
}

export async function updateCdcSourceConnector(name: string, config: Record<string, string>) {
  return updateCdcConnectorConfig("source", name, config, "Failed to update source connector");
}

export async function updateCdcSinkConnector(name: string, config: Record<string, string>) {
  return updateCdcConnectorConfig("sink", name, config, "Failed to update sink connector");
}

export async function updateCdcKafkaConnector(
  name: string,
  config: Record<string, string | boolean>,
  connectUrl?: string
) {
  return updateCdcConnectorConfig(
    "kafka",
    name,
    config,
    "Failed to update Kafka destination connector",
    connectUrl
  );
}

export async function pauseCdcConnector(payload: TCdcConnectorActionPayload) {
  return updateCdcConnectorState(payload, "pause", "put");
}

export async function resumeCdcConnector(payload: TCdcConnectorActionPayload) {
  return updateCdcConnectorState(payload, "resume", "put");
}

export async function restartCdcConnector(payload: TCdcConnectorActionPayload) {
  return updateCdcConnectorState(payload, "restart", "post");
}

export async function deleteCdcConnector(payload: TCdcConnectorActionPayload) {
  return updateCdcConnectorState(payload, "delete", "delete");
}

export async function getCdcConnectorStatus({
  name,
  connectUrl,
}: TCdcConnectorStatusParams): Promise<TCdcConnectorStatusResponse> {
  const response = await axiosInstance.get<TCdcConnectorStatusResponse>(
    `/cdc/api/connectors/${encodeURIComponent(name)}/status`,
    { params: connectUrl ? { connect_url: connectUrl } : undefined }
  );

  if (response.data.success === false || !response.data.data) {
    throw new Error(
      response.data.error?.message || response.data.message || "Failed to get connector status"
    );
  }

  return response.data;
}

export async function getCdcConnectorDetails({
  connector,
  connectUrl,
}: TCdcConnectorDetailsParams): Promise<TCdcConnectorDetailsResponse> {
  const response = await axiosInstance.get<TCdcConnectorDetailsResponse>(
    "/cdc/api/lineage/connector-details",
    {
      params: {
        connector,
        connect_url: connectUrl,
      },
    }
  );

  return response.data;
}

function mapConnectorToTableRow(connector: TCdcConnectorMetadata, index: number) {
  return {
    id: index + 1,
    source: formatConnectorValue(connector.source ?? connector.sourceType ?? connector.source_type),
    sourceConnectorName:
      connector.sourceConnectorName ??
      connector.source_connector_name ??
      connector.connectorSourceName ??
      "-",
    destinationType: formatConnectorValue(connector.destinationType ?? connector.destination_type),
    destinationConnectorName:
      connector.destinationConnectorName ??
      connector.destination_connector_name ??
      connector.connectorDestinationName ??
      connector.connector_name_destination ??
      "-",
    topicKafka: connector.topicKafka ?? connector.topic_kafka ?? connector.topic ?? "-",
    status: formatConnectorValue(
      connector.connectorStatus ?? connector.connector_status ?? connector.status
    ),
    action: "",
  };
}

function formatConnectorValue(value?: string | null) {
  if (!value) return "-";

  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function getCdcApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response as {
      data?: { error?: { message?: string }; message?: string };
    };

    return response.data?.error?.message || response.data?.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
}

async function createCdcConnector(
  endpoint: string,
  payload: TCdcSinkConnectorPayload | TCdcSourceConnectorPayload | TCdcKafkaConnectorPayload,
  fallbackError: string,
  connectUrl?: string
): Promise<TCdcConnectorCreateResponse> {
  try {
    const response = await axiosInstance.post<TCdcConnectorCreateResponse>(endpoint, payload, {
      params: { connect_url: connectUrl },
    });

    if (response.data.success === false) {
      throw new Error(response.data.error?.message || response.data.message || fallbackError);
    }

    return response.data;
  } catch (error) {
    throw new Error(getCdcApiErrorMessage(error, fallbackError), { cause: error });
  }
}

async function updateCdcConnectorConfig(
  kind: "source" | "sink" | "kafka",
  name: string,
  config: Record<string, string | boolean>,
  fallbackError: string,
  connectUrl?: string
): Promise<TCdcConnectorCreateResponse> {
  try {
    const response = await axiosInstance.put<TCdcConnectorCreateResponse>(
      `/cdc/api/connectors/${kind}/${encodeURIComponent(name)}/config`,
      { name, config },
      { params: { connect_url: connectUrl } }
    );

    if (response.data.success === false) {
      throw new Error(response.data.error?.message || response.data.message || fallbackError);
    }

    return response.data;
  } catch (error) {
    throw new Error(getCdcApiErrorMessage(error, fallbackError), { cause: error });
  }
}

async function updateCdcConnectorState(
  { name, connectUrl }: TCdcConnectorActionPayload,
  action: "pause" | "resume" | "restart" | "delete",
  method: "post" | "put" | "delete"
) {
  try {
    const response = await axiosInstance.request<TCdcConnectorActionResponse>({
      method,
      url:
        action === "delete"
          ? `/cdc/api/connectors/${encodeURIComponent(name)}`
          : `/cdc/api/connectors/${encodeURIComponent(name)}/${action}`,
      params: { connect_url: connectUrl },
    });

    if (response.data?.success === false) {
      throw new Error(
        response.data.error?.message || response.data.message || `Failed to ${action} connector`
      );
    }

    return response.data;
  } catch (error) {
    throw new Error(getCdcApiErrorMessage(error, `Failed to ${action} connector`), {
      cause: error,
    });
  }
}
