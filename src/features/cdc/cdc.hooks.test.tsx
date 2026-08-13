import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useQueryMock,
  useMutationMock,
  useQueryClientMock,
  getCdcConnectorsMock,
  getCdcConnectorDetailsMock,
  getCdcConnectorConfigMock,
  getCdcConnectorStatusMock,
  testCdcDatabaseConnectionMock,
  testCdcKafkaConnectionMock,
  uploadCdcSslFileMock,
  checkCdcSlotAvailabilityMock,
  checkCdcPublicationAvailabilityMock,
  createCdcSinkConnectorMock,
  createCdcSourceConnectorMock,
  createCdcKafkaConnectorMock,
  updateCdcSinkConnectorMock,
  updateCdcSourceConnectorMock,
  updateCdcKafkaConnectorMock,
  pauseCdcConnectorMock,
  resumeCdcConnectorMock,
  restartCdcConnectorMock,
  deleteCdcConnectorMock,
  toastSuccessMock,
  toastErrorMock,
} = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  useQueryClientMock: vi.fn(),
  getCdcConnectorsMock: vi.fn(),
  getCdcConnectorDetailsMock: vi.fn(),
  getCdcConnectorConfigMock: vi.fn(),
  getCdcConnectorStatusMock: vi.fn(),
  testCdcDatabaseConnectionMock: vi.fn(),
  testCdcKafkaConnectionMock: vi.fn(),
  uploadCdcSslFileMock: vi.fn(),
  checkCdcSlotAvailabilityMock: vi.fn(),
  checkCdcPublicationAvailabilityMock: vi.fn(),
  createCdcSinkConnectorMock: vi.fn(),
  createCdcSourceConnectorMock: vi.fn(),
  createCdcKafkaConnectorMock: vi.fn(),
  updateCdcSinkConnectorMock: vi.fn(),
  updateCdcSourceConnectorMock: vi.fn(),
  updateCdcKafkaConnectorMock: vi.fn(),
  pauseCdcConnectorMock: vi.fn(),
  resumeCdcConnectorMock: vi.fn(),
  restartCdcConnectorMock: vi.fn(),
  deleteCdcConnectorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();

  return {
    ...actual,
    useMutation: useMutationMock,
    useQuery: useQueryMock,
    useQueryClient: useQueryClientMock,
  };
});

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}));

vi.mock("./cdc.api", () => ({
  getCdcConnectors: getCdcConnectorsMock,
  getCdcConnectorDetails: getCdcConnectorDetailsMock,
  getCdcConnectorConfig: getCdcConnectorConfigMock,
  getCdcConnectorStatus: getCdcConnectorStatusMock,
  testCdcDatabaseConnection: testCdcDatabaseConnectionMock,
  testCdcKafkaConnection: testCdcKafkaConnectionMock,
  uploadCdcSslFile: uploadCdcSslFileMock,
  checkCdcSlotAvailability: checkCdcSlotAvailabilityMock,
  checkCdcPublicationAvailability: checkCdcPublicationAvailabilityMock,
  createCdcSinkConnector: createCdcSinkConnectorMock,
  createCdcSourceConnector: createCdcSourceConnectorMock,
  createCdcKafkaConnector: createCdcKafkaConnectorMock,
  updateCdcSinkConnector: updateCdcSinkConnectorMock,
  updateCdcSourceConnector: updateCdcSourceConnectorMock,
  updateCdcKafkaConnector: updateCdcKafkaConnectorMock,
  pauseCdcConnector: pauseCdcConnectorMock,
  resumeCdcConnector: resumeCdcConnectorMock,
  restartCdcConnector: restartCdcConnectorMock,
  deleteCdcConnector: deleteCdcConnectorMock,
}));

import {
  useAddConnectorModal,
  useAddDestinationConnectorModal,
  useCdcConnectorConfig,
  useCdcConnectorDetails,
  useCdcConnectorStatus,
  useCdcConnectors,
  useCdcConnectionTestMutation,
  useCdcKafkaConnectionTestMutation,
  useCdcKafkaConnectorMutation,
  useCdcSinkConnectorMutation,
  useCdcSourceConnectorMutation,
  useDatabaseAwareDestinationConnectorModal,
  useDatabaseAwareSourceConnectorModal,
  useDeleteCdcConnectorMutation,
  usePauseCdcConnectorMutation,
  useRestartCdcConnectorMutation,
  useResumeCdcConnectorMutation,
  useUpdateCdcKafkaConnectorMutation,
  useUpdateCdcSinkConnectorMutation,
  useUpdateCdcSourceConnectorMutation,
} from "./cdc.hooks";

type QueryOptionsRecord = {
  queryKey?: readonly unknown[];
  queryFn?: (...args: never[]) => unknown;
  enabled?: boolean;
  staleTime?: number;
};

type MutationOptionsRecord = {
  mutationFn?: (variables?: unknown) => unknown;
  onSuccess?: (data: unknown, variables: unknown) => unknown;
};

const queryClient = {
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  fetchQuery: vi.fn(),
};

let connectorConfigResponse:
  | {
      name: string;
      config: Record<string, string>;
    }
  | undefined;

const connectorsResponse = {
  data: {
    content: [
      {
        id: 1,
        source: "Postgres",
        sourceConnectorName: "source-one",
        destinationType: "ClickHouse",
        destinationConnectorName: "sink-one",
        topicKafka: "orders",
        status: "Running",
        action: "",
      },
      {
        id: 2,
        source: "Postgres",
        sourceConnectorName: "source-one",
        destinationType: "Kafka",
        destinationConnectorName: "mirror-one",
        topicKafka: "orders",
        status: "Running",
        action: "",
      },
      {
        id: 3,
        source: "Postgres",
        sourceConnectorName: "-",
        destinationType: "-",
        destinationConnectorName: "-",
        topicKafka: "-",
        status: "Running",
        action: "",
      },
    ],
    totalPages: 1,
    totalElements: 3,
  },
  status: "success",
  message: "",
};

const sourceDetailsResponse = {
  data: {
    connectorName: "source-one",
    type: "SOURCE",
    status: "RUNNING",
    nodes: [
      {
        id: "source-one",
        label: "Source One",
        type: "SOURCE",
        layer: "source",
        status: "RUNNING",
        dbType: "POSTGRESQL",
        ip: null,
        databaseIncludeList: [],
        schemaIncludeList: ["public"],
        tableIncludeList: ["public.orders"],
        topics: ["source-one.public.orders"],
      },
    ],
    edges: [],
  },
};

function getQueryOptions(index = 0) {
  return useQueryMock.mock.calls[index]?.[0] as QueryOptionsRecord;
}

function getLastMutationOptions() {
  return useMutationMock.mock.calls[
    useMutationMock.mock.calls.length - 1
  ]?.[0] as MutationOptionsRecord;
}

function fillLegacySourceForm(result: { current: ReturnType<typeof useAddConnectorModal> }) {
  act(() => {
    result.current.updateStepField("step1", "databaseType", "POSTGRESQL");
    result.current.updateStepField("step1", "connectorName", "source-one");
    result.current.updateStepField("step1", "taskMax", "1");
    result.current.updateStepField("step2", "databaseHostname", "db.internal");
    result.current.updateStepField("step2", "databasePort", "5432");
    result.current.updateStepField("step2", "databaseUsername", "cdc");
    result.current.updateStepField("step2", "databasePassword", "secret");
    result.current.updateStepField("step2", "databaseName", "orders");
    result.current.updateStepField("step3", "schemaIncludeList", "public");
    result.current.updateStepField("step3", "tableIncludeList", "public.orders");
    result.current.updateStepField("step3", "snapshotIncludeCollectionList", "public.orders");
    result.current.updateStepField("step4", "snapshotMode", "initial");
    result.current.updateStepField("step4", "slotName", "orders_slot");
    result.current.updateStepField("step4", "publicationName", "orders_publication");
    result.current.updateStepField("step4", "pluginName", "pgoutput");
    result.current.updateStepField("step4", "tombstonesOnDelete", "false");
  });
}

describe("CDC query and mutation hooks", () => {
  beforeEach(() => {
    vi.useRealTimers();
    queryClient.invalidateQueries.mockClear();
    queryClient.fetchQuery.mockReset();
    useQueryMock.mockReset();
    useMutationMock.mockReset();
    useQueryClientMock.mockReset().mockReturnValue(queryClient);
    toastSuccessMock.mockReset();
    toastErrorMock.mockReset();

    for (const mock of [
      getCdcConnectorsMock,
      getCdcConnectorDetailsMock,
      getCdcConnectorConfigMock,
      getCdcConnectorStatusMock,
      testCdcDatabaseConnectionMock,
      testCdcKafkaConnectionMock,
      createCdcSinkConnectorMock,
      createCdcSourceConnectorMock,
      createCdcKafkaConnectorMock,
      updateCdcSinkConnectorMock,
      updateCdcSourceConnectorMock,
      updateCdcKafkaConnectorMock,
      pauseCdcConnectorMock,
      resumeCdcConnectorMock,
      restartCdcConnectorMock,
      deleteCdcConnectorMock,
    ]) {
      mock.mockReset().mockResolvedValue({ success: true });
    }
    uploadCdcSslFileMock.mockReset().mockResolvedValue("/data/ssl/db/clickhouse-ssl/uploaded.crt");
    checkCdcSlotAvailabilityMock.mockReset().mockResolvedValue(true);
    checkCdcPublicationAvailabilityMock.mockReset().mockResolvedValue(true);

    useQueryMock.mockImplementation((options: QueryOptionsRecord) => {
      if (options.queryKey?.[1] === "connectors") return { data: connectorsResponse };
      if (options.queryKey?.[1] === "connector-config") {
        return { data: connectorConfigResponse, isLoading: false };
      }
      if (options.queryKey?.[1] === "connector-details") {
        return { data: sourceDetailsResponse, isLoading: false };
      }
      return { data: undefined, isLoading: false };
    });
    connectorConfigResponse = undefined;

    useMutationMock.mockImplementation((options: MutationOptionsRecord) => ({
      ...options,
      isPending: false,
      mutateAsync: vi.fn(async (variables: unknown) =>
        options.mutationFn ? options.mutationFn(variables) : undefined
      ),
    }));
  });

  it("enables detail, config, and status queries only for usable names", () => {
    renderHook(() => useCdcConnectors());
    renderHook(() => useCdcConnectorDetails({ connector: "", connectUrl: "" }));
    renderHook(() => useCdcConnectorDetails({ connector: "source-one", connectUrl: "" }, false));
    renderHook(() => useCdcConnectorConfig({ name: "", connectUrl: "" }));
    renderHook(() => useCdcConnectorConfig({ name: "source-one", connectUrl: "" }));
    renderHook(() => useCdcConnectorStatus({ name: "", connectUrl: "" }));
    renderHook(() => useCdcConnectorStatus({ name: "source-one", connectUrl: "" }, false));

    expect(getQueryOptions(0).queryKey).toEqual(["cdc", "connectors"]);
    expect(getQueryOptions(1).enabled).toBe(false);
    expect(getQueryOptions(2).enabled).toBe(false);
    expect(getQueryOptions(3).enabled).toBe(false);
    expect(getQueryOptions(4).enabled).toBe(true);
    expect(getQueryOptions(5).enabled).toBe(false);
    expect(getQueryOptions(6).enabled).toBe(false);
    expect(getQueryOptions(6).staleTime).toBe(0);
  });

  it("exposes database and Kafka connection test mutations", async () => {
    const databaseHook = renderHook(() => useCdcConnectionTestMutation());
    const databasePayload = {
      type: "POSTGRESQL",
      host: "db.internal",
      port: 5432,
      databaseName: "orders",
      username: "cdc",
      password: "secret",
    };
    await act(async () => {
      await databaseHook.result.current.mutateAsync(databasePayload);
    });
    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith(databasePayload);

    const kafkaHook = renderHook(() => useCdcKafkaConnectionTestMutation());
    await act(async () => {
      await kafkaHook.result.current.mutateAsync();
    });
    expect(testCdcKafkaConnectionMock).toHaveBeenCalledOnce();
  });

  it("keeps save mutations pending while refreshing the connector list and lineage", async () => {
    vi.useFakeTimers();
    const hooks = [
      useCdcSinkConnectorMutation,
      useCdcSourceConnectorMutation,
      useUpdateCdcSourceConnectorMutation,
      useUpdateCdcSinkConnectorMutation,
      useUpdateCdcKafkaConnectorMutation,
    ];

    for (const hook of hooks) {
      useMutationMock.mockClear();
      renderHook(() => hook());
      const options = getLastMutationOptions();
      if (!options.onSuccess) throw new Error("Save mutation success callback is missing");

      const pending = options.onSuccess(undefined, undefined);
      await vi.advanceTimersByTimeAsync(1000);
      await pending;

      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["cdc", "connectors"],
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["cdc", "connector-details"],
      });
      queryClient.invalidateQueries.mockClear();
    }
  });

  it("polls until a Kafka connector appears before invalidating lineage", async () => {
    vi.useFakeTimers();
    queryClient.fetchQuery
      .mockRejectedValueOnce(new Error("temporary failure"))
      .mockResolvedValueOnce({ data: { content: [{ destinationConnectorName: "other" }] } })
      .mockResolvedValueOnce({ data: { content: [{ destinationConnectorName: " mirror-one " }] } });

    renderHook(() => useCdcKafkaConnectorMutation());
    const options = getLastMutationOptions();
    if (!options.onSuccess) throw new Error("Kafka mutation success callback is missing");

    const pending = options.onSuccess(undefined, { name: "mirror-one" });
    await vi.advanceTimersByTimeAsync(2000);
    await pending;

    expect(queryClient.fetchQuery).toHaveBeenCalledTimes(3);
    expect(queryClient.fetchQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ queryKey: ["cdc", "connectors"], staleTime: 0 })
    );
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connector-details"],
    });
  });

  it.each([
    [usePauseCdcConnectorMutation, pauseCdcConnectorMock],
    [useResumeCdcConnectorMutation, resumeCdcConnectorMock],
    [useRestartCdcConnectorMutation, restartCdcConnectorMock],
    [useDeleteCdcConnectorMutation, deleteCdcConnectorMock],
  ])("invalidates list, lineage, and status after a connector action", async (hook, apiMock) => {
    const connector = { name: "source-one", connectUrl: "" };
    const { result } = renderHook(() => hook());

    await act(async () => {
      await result.current.mutateAsync(connector);
    });
    expect(apiMock).toHaveBeenCalledWith(connector);

    const options = getLastMutationOptions();
    if (!options.onSuccess) throw new Error("Connector action success callback is missing");
    await options.onSuccess(undefined, connector);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connectors"],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connector-details"],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connector-status", "source-one"],
    });
  });

  it("handles the legacy source modal connection, navigation, create, and error flows", async () => {
    const onOpenChange = vi.fn();
    const onCreationError = vi.fn();
    const { result } = renderHook(() =>
      useAddConnectorModal({ open: false, onOpenChange }, onCreationError)
    );

    expect(result.current.databaseConnectionFieldsFilled).toBe(false);
    expect(result.current.nextDisabled).toBe(false);

    act(() => {
      result.current.updateStepField("step2", "databasePort", "invalid");
    });
    await act(async () => {
      await result.current.handleRunConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("failed");
    expect(toastErrorMock).toHaveBeenCalledWith("Database port must be a valid number");

    fillLegacySourceForm(result);
    testCdcDatabaseConnectionMock.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await result.current.handleRunConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("connected");
    expect(result.current.databaseConnectionFieldsFilled).toBe(true);
    expect(result.current.nextDisabled).toBe(false);

    act(() => result.current.handleNext());
    expect(result.current.step).toBe(2);
    act(() => result.current.handleBack());
    expect(result.current.step).toBe(1);
    act(() => result.current.setStep(4));
    act(() => result.current.handleNext());
    expect(result.current.showPreview).toBe(true);

    createCdcSourceConnectorMock.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await result.current.handleCreateNow();
    });
    expect(createCdcSourceConnectorMock).toHaveBeenCalledWith({
      name: "source-one",
      config: expect.objectContaining({
        "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
        "database.hostname": "db.internal",
        "database.port": "5432",
        "table.include.list": "public.orders",
      }),
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.step).toBe(1);

    createCdcSourceConnectorMock.mockRejectedValueOnce(new Error("Source already exists"));
    await act(async () => {
      await result.current.handleCreateNow();
    });
    expect(onCreationError).toHaveBeenCalledWith(
      expect.any(Error),
      "Failed to create source connector",
      expect.objectContaining({ "database.hostname": expect.any(String) })
    );
  });

  it("handles the legacy destination modal source options and both create branches", async () => {
    const onOpenChange = vi.fn();
    const onCreationError = vi.fn();
    const { result } = renderHook(() =>
      useAddDestinationConnectorModal({ open: false, onOpenChange }, onCreationError)
    );

    expect(result.current.sourceOptions).toEqual([{ value: "source-one", label: "source-one" }]);
    expect(result.current.steps).toHaveLength(4);

    act(() => {
      result.current.handleSourceNameChange("source-one");
      result.current.updateField("sourceTopic", "source-one.public.orders");
      result.current.updateField("destinationConnectorName", "sink-one");
    });
    expect(result.current.form.sourceConnectorName).toBe("source-one");
    expect(result.current.form.sourceTableCollection).toBe("");

    act(() => result.current.handleDestinationTypeChange("kafka"));
    expect(result.current.steps).toHaveLength(4);
    expect(result.current.form.destinationType).toBe("kafka");

    act(() => result.current.handleDestinationTypeChange("database"));
    await act(async () => {
      await result.current.handleRunDatabaseConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("connected");

    await act(async () => {
      await result.current.handleCreateNow();
    });
    expect(createCdcSinkConnectorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "sink-one",
        config: expect.objectContaining({
          topics: "source-one.public.orders",
          topic2TableMap: "source-one.public.orders=",
        }),
      })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);

    act(() => {
      result.current.handleDestinationTypeChange("kafka");
      result.current.updateField("kafkaConnectorName", "mirror-one");
    });
    await act(async () => {
      await result.current.handleCreateNow();
    });
    expect(createCdcKafkaConnectorMock).toHaveBeenCalledWith(
      expect.objectContaining({ name: "mirror-one" })
    );
  });

  it("resets the legacy destination modal and reports connection failures", async () => {
    const onOpenChange = vi.fn();
    const onCreationError = vi.fn();
    const { result } = renderHook(() =>
      useAddDestinationConnectorModal({ open: false, onOpenChange }, onCreationError)
    );

    act(() => {
      result.current.updateField("destinationDatabasePort", "not-a-port");
    });
    await act(async () => {
      await result.current.handleRunDatabaseConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("failed");

    act(() => {
      result.current.setShowPreview(true);
      result.current.setConfirmationOpen(true);
    });
    act(() => result.current.resetForm());
    expect(result.current.step).toBe(1);
    expect(result.current.showPreview).toBe(false);
    expect(result.current.confirmationOpen).toBe(false);
    expect(result.current.form.destinationType).toBe("database");
  });

  it("validates and creates a database-aware PostgreSQL source", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({ open: true, onOpenChange })
    );

    act(() => result.current.selectDatabase("POSTGRESQL"));
    act(() => {
      result.current.updateConfig("name", "source-aware");
      result.current.updateConfig("tasks.max", "1");
      result.current.updateConfig("database.hostname", "db.internal");
      result.current.updateConfig("database.port", "invalid");
      result.current.updateConfig("database.user", "cdc");
      result.current.updateConfig("database.password", "secret");
      result.current.updateConfig("database.dbname", "orders");
      result.current.updateConfig("schema.include.list", "public");
      result.current.updateConfig("table.include.list", "public.orders");
      result.current.updateConfig("slot.name", "orders_slot");
    });

    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("failed");
    expect(toastErrorMock).toHaveBeenCalledWith("Database port must be a valid number");

    act(() => result.current.updateConfig("database.port", "5432"));
    testCdcDatabaseConnectionMock.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await result.current.runConnectionTest();
    });

    expect(result.current.databaseConnectionStatus).toBe("connected");
    expect(result.current.databaseConnectionFieldsFilled).toBe(true);
    expect(result.current.isFormComplete).toBe(true);
    expect(result.current.databaseOptions).toHaveLength(5);

    act(() => result.current.handleNext());
    expect(result.current.step).toBe(2);
    act(() => result.current.setStep(4));
    act(() => result.current.handleNext());
    expect(result.current.showPreview).toBe(true);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSourceConnectorMock).toHaveBeenCalledWith({
      name: "source-aware",
      config: expect.objectContaining({
        "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
        "database.port": "5432",
        "publication.autocreate.mode": "filtered",
        "table.include.list": "public.orders",
      }),
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.databaseType).toBe("");
  });

  it("debounces PostgreSQL source slot and publication availability checks", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({ open: true, onOpenChange: vi.fn() })
    );

    act(() => {
      result.current.selectDatabase("POSTGRESQL");
      result.current.setStep(4);
      result.current.updateConfig("publication.name", "dbz_publication");
      result.current.updateConfig("slot.name", "cdc_slot_order");
    });

    expect(checkCdcSlotAvailabilityMock).not.toHaveBeenCalled();
    expect(checkCdcPublicationAvailabilityMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(499);
    });
    expect(checkCdcSlotAvailabilityMock).not.toHaveBeenCalled();
    expect(checkCdcPublicationAvailabilityMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(checkCdcSlotAvailabilityMock).toHaveBeenCalledWith("cdc_slot_order");
    expect(checkCdcPublicationAvailabilityMock).toHaveBeenCalledWith("dbz_publication");

    vi.useRealTimers();
    await waitFor(() => {
      expect(result.current.slotAvailabilityStatus).toBe("available");
      expect(result.current.publicationAvailabilityStatus).toBe("available");
    });
  });

  it("uses PostgreSQL source SSL keys for connection tests, uploads, and connector config", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({ open: true, onOpenChange })
    );

    act(() => {
      result.current.selectDatabase("POSTGRESQL");
      result.current.updateConfig("name", "postgres-ssl-source");
      result.current.updateConfig("tasks.max", "1");
      result.current.updateConfig("database.hostname", "source.internal");
      result.current.updateConfig("database.port", "5432");
      result.current.updateConfig("database.user", "cdc");
      result.current.updateConfig("database.password", "secret");
      result.current.updateConfig("database.dbname", "orders");
      result.current.updateConfig("database.sslmode", "verify-full");
      result.current.updateConfig("database.sslcert", "/data/ssl/db/postgresql-ssl/client.crt");
      result.current.updateConfig("database.sslkey", "/data/ssl/db/postgresql-ssl/client-key.pem");
      result.current.updateConfig("schema.include.list", "public");
      result.current.updateConfig("table.include.list", "public.orders");
      result.current.updateConfig("slot.name", "orders_slot");
    });

    const sslFile = new File(["root certificate"], "ca.crt", {
      type: "application/x-x509-ca-cert",
    });
    const uploadedSslPath = "/data/ssl/db/postgresql-ssl/uploaded-ca.crt";
    uploadCdcSslFileMock.mockResolvedValueOnce(uploadedSslPath);
    await act(async () => {
      await expect(result.current.uploadSslFile(sslFile, "sslRootCert")).resolves.toBe(
        uploadedSslPath
      );
    });

    expect(uploadCdcSslFileMock).toHaveBeenCalledWith(sslFile, "POSTGRESQL");
    expect(result.current.config["database.sslrootcert"]).toBe(uploadedSslPath);

    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith({
      type: "POSTGRESQL",
      host: "source.internal",
      port: 5432,
      databaseName: "orders",
      username: "cdc",
      password: "secret",
      ssl: true,
      sslMode: "verify-full",
      sslRootCert: uploadedSslPath,
      sslCert: "/data/ssl/db/postgresql-ssl/client.crt",
      sslKey: "/data/ssl/db/postgresql-ssl/client-key.pem",
    });
    expect(result.current.isFormComplete).toBe(true);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSourceConnectorMock).toHaveBeenCalledWith({
      name: "postgres-ssl-source",
      config: expect.objectContaining({
        "database.sslmode": "verify-full",
        "database.sslrootcert": uploadedSslPath,
        "database.sslcert": "/data/ssl/db/postgresql-ssl/client.crt",
        "database.sslkey": "/data/ssl/db/postgresql-ssl/client-key.pem",
      }),
    });
  });

  it("blocks PostgreSQL source preview when a slot or publication is unavailable", async () => {
    vi.useFakeTimers();
    checkCdcSlotAvailabilityMock.mockResolvedValueOnce(false);

    const { result } = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({ open: true, onOpenChange: vi.fn() })
    );

    act(() => {
      result.current.selectDatabase("POSTGRESQL");
      result.current.setStep(4);
      result.current.updateConfig("publication.name", "dbz_publication");
      result.current.updateConfig("slot.name", "cdc_slot_smoke");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(result.current.slotAvailabilityStatus).toBe("unavailable");
    expect(result.current.hasAvailabilityConflict).toBe(true);
    expect(result.current.stepCompletion[3]).toBe(false);

    act(() => result.current.handleNext());
    expect(result.current.showPreview).toBe(false);
    expect(toastErrorMock).toHaveBeenCalledWith("Publication name or slot name is already in use");

    vi.useRealTimers();
  });

  it("loads database-aware source edit data and preserves the selected database profile", async () => {
    const editConfig = {
      name: "mysql-source",
      config: {
        name: "mysql-source",
        "connector.class": "io.debezium.connector.mysql.MySqlConnector",
        "tasks.max": "1",
        "database.hostname": "mysql.internal",
        "database.port": "3306",
        "database.user": "cdc",
        "database.password": "stored-secret",
        "database.include.list": "orders",
        "table.include.list": "orders.items",
        "snapshot.mode": "initial",
      },
    };
    const hook = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({
        open: true,
        onOpenChange: vi.fn(),
        editConnectorName: "mysql-source",
      })
    );
    connectorConfigResponse = editConfig;
    hook.rerender();

    await waitFor(() => expect(hook.result.current.databaseType).toBe("MYSQL"));
    expect(hook.result.current.config.name).toBe("mysql-source");
    expect(hook.result.current.profile?.label).toBe("MySQL DB");
    expect(hook.result.current.databaseConnectionFieldsFilled).toBe(true);
    expect(hook.result.current.databaseConnectionStatus).toBe("idle");
    expect(hook.result.current.stepCompletion[1]).toBe(false);
    expect(hook.result.current.initialConfig).toMatchObject({
      "connector.class": "io.debezium.connector.mysql.MySqlConnector",
    });

    await act(async () => {
      await hook.result.current.runConnectionTest();
    });
    expect(hook.result.current.databaseConnectionStatus).toBe("connected");
    expect(hook.result.current.stepCompletion[1]).toBe(true);
  });

  it("requires a successful database connection test before editing a destination", async () => {
    const editConfig = {
      name: "postgres-sink",
      config: {
        name: "postgres-sink",
        "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
        "tasks.max": "1",
        "source.connector.name": "source-one",
        topics: "source-one.public.orders",
        "connection.url": "jdbc:postgresql://target.internal:5432/warehouse",
        "connection.username": "sink",
        "connection.password": "secret",
        "table.name.format": "public.orders",
        "insert.mode": "upsert",
      },
    };
    const hook = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({
        open: true,
        onOpenChange: vi.fn(),
        editConnectorName: "postgres-sink",
        editSourceName: "source-one",
      })
    );
    connectorConfigResponse = editConfig;
    hook.rerender();

    await waitFor(() => expect(hook.result.current.databaseType).toBe("POSTGRESQL"));
    expect(hook.result.current.connectionStatus).toBe("idle");
    expect(hook.result.current.stepCompletion[1]).toBe(false);
    expect(hook.result.current.isFormComplete).toBe(false);

    await act(async () => {
      await hook.result.current.runConnectionTest();
    });
    expect(hook.result.current.connectionStatus).toBe("connected");
    expect(hook.result.current.stepCompletion[1]).toBe(true);
    expect(hook.result.current.isFormComplete).toBe(true);
  });

  it("requires a successful Kafka connection test before editing a Kafka destination", async () => {
    const editConfig = {
      name: "mirror-sink",
      config: {
        name: "mirror-sink",
        "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
        "tasks.max": "1",
        "source.connector.name": "source-one",
        topics: "source-one.public.orders",
        "target.cluster.bootstrap.servers": "broker.internal:9092",
        "target.cluster.security.protocol": "PLAINTEXT",
        "target.cluster.alias": "target",
      },
    };
    const hook = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({
        open: true,
        onOpenChange: vi.fn(),
        editConnectorName: "mirror-sink",
        editSourceName: "source-one",
      })
    );
    connectorConfigResponse = editConfig;
    hook.rerender();

    await waitFor(() => expect(hook.result.current.isKafkaDestination).toBe(true));
    expect(hook.result.current.kafkaConnectionStatus).toBe("idle");
    expect(hook.result.current.stepCompletion[1]).toBe(false);

    await act(async () => {
      await hook.result.current.runKafkaConnectionTest();
    });
    expect(hook.result.current.kafkaConnectionStatus).toBe("connected");
    expect(hook.result.current.stepCompletion[1]).toBe(true);
  });

  it("creates a database-aware PostgreSQL destination with a JDBC URL", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange })
    );

    act(() => {
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "postgres-sink");
      result.current.updateConfig("database.host", "target.internal");
      result.current.updateConfig("database.port", "5432");
      result.current.updateConfig("database.name", "warehouse");
      result.current.updateConfig("connection.username", "sink");
      result.current.updateConfig("connection.password", "secret");
      result.current.updateConfig("table.name.format", "orders");
      result.current.updateConfig("insert.mode", "upsert");
    });

    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(result.current.connectionStatus).toBe("connected");
    expect(result.current.isFormComplete).toBe(true);
    expect(result.current.sourceOptions).toEqual([{ value: "source-one", label: "source-one" }]);
    expect(result.current.sourceTopics).toEqual(["source-one.public.orders"]);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSinkConnectorMock).toHaveBeenCalledWith({
      name: "postgres-sink",
      config: expect.objectContaining({
        "connection.url": "jdbc:postgresql://target.internal:5432/warehouse",
        "table.name.format": "public.orders",
      }),
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("uses PostgreSQL SSL settings for connection tests, uploads, and the JDBC URL", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange })
    );

    act(() => {
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "postgres-ssl-sink");
      result.current.updateConfig("database.host", "target.internal");
      result.current.updateConfig("database.port", "5432");
      result.current.updateConfig("database.name", "warehouse");
      result.current.updateConfig("connection.username", "sink");
      result.current.updateConfig("connection.password", "secret");
      result.current.updateConfig("ssl", "true");
      result.current.updateConfig("sslMode", "verify-full");
      result.current.updateConfig("sslRootCert", "/data/ssl/db/postgresql-ssl/ca.crt");
      result.current.updateConfig("sslCert", "/data/ssl/db/postgresql-ssl/client.crt");
      result.current.updateConfig("sslKey", "/data/ssl/db/postgresql-ssl/client-key.pem");
      result.current.updateConfig("table.name.format", "orders");
      result.current.updateConfig("insert.mode", "upsert");
    });

    const sslFile = new File(["root certificate"], "ca.crt", {
      type: "application/x-x509-ca-cert",
    });
    const uploadedSslPath = "/data/ssl/db/postgresql-ssl/uploaded-ca.crt";
    uploadCdcSslFileMock.mockResolvedValueOnce(uploadedSslPath);
    await act(async () => {
      await expect(
        result.current.uploadSslFile(sslFile, "sslRootCert", "POSTGRESQL")
      ).resolves.toBe(uploadedSslPath);
    });
    expect(uploadCdcSslFileMock).toHaveBeenCalledWith(sslFile, "POSTGRESQL");
    expect(result.current.config.sslRootCert).toBe(uploadedSslPath);
    expect(result.current.config.sslCert).toBe("/data/ssl/db/postgresql-ssl/client.crt");
    expect(result.current.config.sslKey).toBe("/data/ssl/db/postgresql-ssl/client-key.pem");

    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith({
      type: "POSTGRESQL",
      host: "target.internal",
      port: 5432,
      databaseName: "warehouse",
      username: "sink",
      password: "secret",
      ssl: true,
      sslMode: "verify-full",
      sslRootCert: uploadedSslPath,
      sslCert: "/data/ssl/db/postgresql-ssl/client.crt",
      sslKey: "/data/ssl/db/postgresql-ssl/client-key.pem",
    });

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSinkConnectorMock).toHaveBeenCalledWith({
      name: "postgres-ssl-sink",
      config: expect.objectContaining({
        "connection.url":
          "jdbc:postgresql://target.internal:5432/warehouse?sslmode=verify-full&sslrootcert=/data/ssl/db/postgresql-ssl/uploaded-ca.crt&sslcert=/data/ssl/db/postgresql-ssl/client.crt&sslkey=/data/ssl/db/postgresql-ssl/client-key.pem",
      }),
    });
  });

  it("allows PostgreSQL SSL with only the certificate paths that are needed", async () => {
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange: vi.fn() })
    );

    act(() => {
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "postgres-partial-ssl");
      result.current.updateConfig("database.host", "target.internal");
      result.current.updateConfig("database.port", "5432");
      result.current.updateConfig("database.name", "warehouse");
      result.current.updateConfig("connection.username", "sink");
      result.current.updateConfig("connection.password", "secret");
      result.current.updateConfig("ssl", "true");
      result.current.updateConfig("sslMode", "require");
      result.current.updateConfig("sslRootCert", "/data/ssl/db/postgresql-ssl/ca.crt");
      result.current.updateConfig("table.name.format", "orders");
      result.current.updateConfig("insert.mode", "upsert");
    });

    await act(async () => {
      await result.current.runConnectionTest();
    });

    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith({
      type: "POSTGRESQL",
      host: "target.internal",
      port: 5432,
      databaseName: "warehouse",
      username: "sink",
      password: "secret",
      ssl: true,
      sslMode: "require",
      sslRootCert: "/data/ssl/db/postgresql-ssl/ca.crt",
    });
    expect(result.current.isFormComplete).toBe(true);
  });

  it("builds the ClickHouse destination payload and validates its connection fields", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange })
    );

    act(() => {
      result.current.selectDatabase("CLICKHOUSE");
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "clickhouse-sink");
      result.current.updateConfig("hostname", "clickhouse.internal");
      result.current.updateConfig("port", "8123");
      result.current.updateConfig("database", "warehouse");
      result.current.updateConfig("username", "sink");
      result.current.updateConfig("password", "secret");
      result.current.updateConfig("ssl", "true");
      result.current.updateConfig("sslRootCert", "/data/ssl/db/clickhouse-ssl/ca.crt");
      result.current.updateConfig("sslCert", "/data/ssl/db/clickhouse-ssl/client.crt");
      result.current.updateConfig("sslKey", "/data/ssl/db/clickhouse-ssl/client-key.pem");
      result.current.updateConfig("clickhouse.target.table", "orders");
    });

    const sslUploads = [
      {
        file: new File(["root certificate"], "ca.crt", {
          type: "application/x-x509-ca-cert",
        }),
        field: "sslRootCert",
        path: "/data/ssl/db/clickhouse-ssl/uploaded-ca.crt",
      },
      {
        file: new File(["client certificate"], "client.crt", {
          type: "application/x-x509-user-cert",
        }),
        field: "sslCert",
        path: "/data/ssl/db/clickhouse-ssl/uploaded-client.crt",
      },
      {
        file: new File(["client key"], "client-key.pem", {
          type: "application/x-pem-file",
        }),
        field: "sslKey",
        path: "/data/ssl/db/clickhouse-ssl/uploaded-client-key.pem",
      },
    ] as const;

    for (const upload of sslUploads) {
      uploadCdcSslFileMock.mockResolvedValueOnce(upload.path);
      await act(async () => {
        await expect(result.current.uploadSslFile(upload.file, upload.field)).resolves.toBe(
          upload.path
        );
      });
      expect(uploadCdcSslFileMock).toHaveBeenLastCalledWith(upload.file, "CLICKHOUSE");
    }
    expect(result.current.config.sslRootCert).toBe(sslUploads[0].path);
    expect(result.current.config.sslCert).toBe(sslUploads[1].path);
    expect(result.current.config.sslKey).toBe(sslUploads[2].path);

    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(result.current.connectionStatus).toBe("connected");
    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith({
      type: "CLICKHOUSE",
      host: "clickhouse.internal",
      port: 8123,
      databaseName: "warehouse",
      username: "sink",
      password: "secret",
      ssl: true,
      sslMode: "STRICT",
      sslRootCert: "/data/ssl/db/clickhouse-ssl/uploaded-ca.crt",
      sslCert: "/data/ssl/db/clickhouse-ssl/uploaded-client.crt",
      sslKey: "/data/ssl/db/clickhouse-ssl/uploaded-client-key.pem",
    });
    expect(result.current.isFormComplete).toBe(true);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSinkConnectorMock).toHaveBeenCalledWith({
      name: "clickhouse-sink",
      config: expect.objectContaining({
        "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
        topic2TableMap: "source-one.public.orders=orders",
        port: "8123",
        client_version: "V1",
        ssl: "true",
        sslMode: "STRICT",
        sslRootCert: "/data/ssl/db/clickhouse-ssl/uploaded-ca.crt",
        sslCert: "/data/ssl/db/clickhouse-ssl/uploaded-client.crt",
        sslKey: "/data/ssl/db/clickhouse-ssl/uploaded-client-key.pem",
      }),
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("allows ClickHouse SSL with only one certificate path", async () => {
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange: vi.fn() })
    );

    act(() => {
      result.current.selectDatabase("CLICKHOUSE");
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "clickhouse-partial-ssl");
      result.current.updateConfig("hostname", "clickhouse.internal");
      result.current.updateConfig("port", "8123");
      result.current.updateConfig("database", "warehouse");
      result.current.updateConfig("username", "sink");
      result.current.updateConfig("password", "secret");
      result.current.updateConfig("ssl", "true");
      result.current.updateConfig("sslRootCert", "/data/ssl/db/clickhouse-ssl/ca.crt");
      result.current.updateConfig("clickhouse.target.table", "orders");
    });

    await act(async () => {
      await result.current.runConnectionTest();
    });

    expect(testCdcDatabaseConnectionMock).toHaveBeenCalledWith({
      type: "CLICKHOUSE",
      host: "clickhouse.internal",
      port: 8123,
      databaseName: "warehouse",
      username: "sink",
      password: "secret",
      ssl: true,
      sslMode: "STRICT",
      sslRootCert: "/data/ssl/db/clickhouse-ssl/ca.crt",
    });
    expect(result.current.isFormComplete).toBe(true);
  });

  it("normalizes Kafka security settings and creates a database-aware Kafka destination", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange })
    );

    act(() => result.current.selectDestinationType("kafka"));
    act(() => result.current.updateConfig("target.cluster.security.protocol", "SASL_SSL"));
    expect(result.current.config["target.cluster.sasl.mechanism"]).toBe("PLAIN");
    expect(result.current.config["target.cluster.ssl.truststore.type"]).toBe("JKS");
    expect(result.current.config["ui.use_mtls"]).toBe("true");

    const truststoreFile = new File(["truststore"], "kafka.truststore.jks", {
      type: "application/octet-stream",
    });
    const uploadedTruststorePath = "/data/ssl/kafka-target/kafka.truststore.jks";
    uploadCdcSslFileMock.mockResolvedValueOnce(uploadedTruststorePath);
    await act(async () => {
      await expect(
        result.current.uploadSslFile(
          truststoreFile,
          "sslRootCert",
          "KAFKA_TARGET",
          "target.cluster.ssl.truststore.location"
        )
      ).resolves.toBe(uploadedTruststorePath);
    });
    expect(uploadCdcSslFileMock).toHaveBeenCalledWith(truststoreFile, "KAFKA_TARGET");
    expect(result.current.config["target.cluster.ssl.truststore.location"]).toBe(
      uploadedTruststorePath
    );
    expect(result.current.config.sslRootCert).toBeUndefined();

    act(() => result.current.updateConfig("target.cluster.security.protocol", "PLAINTEXT"));
    expect(result.current.config["target.cluster.sasl.mechanism"]).toBeUndefined();
    expect(result.current.config["target.cluster.ssl.truststore.type"]).toBeUndefined();

    act(() => {
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "mirror-one");
      result.current.updateConfig("target.cluster.bootstrap.servers", "broker.internal:9092");
    });

    await act(async () => {
      await result.current.runKafkaConnectionTest();
    });
    expect(result.current.kafkaConnectionStatus).toBe("connected");
    expect(result.current.isKafkaConnectionComplete).toBe(true);
    expect(result.current.isFormComplete).toBe(true);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcKafkaConnectorMock).toHaveBeenCalledWith({
      name: "mirror-one",
      connectUrl: undefined,
      config: expect.objectContaining({
        "source.db.type": "POSTGRESQL",
        "source.table.collection": "public.orders",
        "target.cluster.bootstrap.servers": "broker.internal:9092",
      }),
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
