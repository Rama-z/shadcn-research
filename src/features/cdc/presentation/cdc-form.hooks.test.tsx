import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useQueryMock,
  useMutationMock,
  useQueryClientMock,
  getCdcConnectorConfigMock,
  testCdcDatabaseConnectionMock,
  testCdcKafkaConnectionMock,
  uploadCdcSslFileMock,
  checkCdcSlotAvailabilityMock,
  checkCdcPublicationAvailabilityMock,
  createCdcSourceConnectorMock,
  saveCdcDatabaseDestinationMock,
  saveCdcKafkaConnectorMock,
  toastSuccessMock,
  toastErrorMock,
} = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  useQueryClientMock: vi.fn(),
  getCdcConnectorConfigMock: vi.fn(),
  testCdcDatabaseConnectionMock: vi.fn(),
  testCdcKafkaConnectionMock: vi.fn(),
  uploadCdcSslFileMock: vi.fn(),
  checkCdcSlotAvailabilityMock: vi.fn(),
  checkCdcPublicationAvailabilityMock: vi.fn(),
  createCdcSourceConnectorMock: vi.fn(),
  saveCdcDatabaseDestinationMock: vi.fn(),
  saveCdcKafkaConnectorMock: vi.fn(),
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

vi.mock("../composition", async () => {
  const { createCdcConnectionTestCommands } =
    await import("../application/cdc-connection-test.commands");

  return {
    cdcReadGateway: {
      listRelationships: vi.fn(),
      getLineage: vi.fn(),
    },
    cdcConnectionTestCommands: createCdcConnectionTestCommands({
      testDatabase: testCdcDatabaseConnectionMock,
      testConfiguredKafkaService: testCdcKafkaConnectionMock,
    }),
    cdcSslUploadCommand: { upload: uploadCdcSslFileMock },
    cdcSourceCommands: {
      loadDraft: getCdcConnectorConfigMock,
      checkAvailability: ({ kind, name }: { kind: "publication" | "slot"; name: string }) =>
        kind === "publication"
          ? checkCdcPublicationAvailabilityMock(name)
          : checkCdcSlotAvailabilityMock(name),
      save: createCdcSourceConnectorMock,
    },
    cdcDatabaseDestinationCommands: { save: saveCdcDatabaseDestinationMock },
    cdcKafkaCommands: { save: saveCdcKafkaConnectorMock },
  };
});

import {
  useCdcConnectorDetails,
  useCdcConnectors,
  useDatabaseAwareDestinationConnectorModal,
  useDatabaseAwareSourceConnectorModal,
} from "./cdc-form.hooks";
import { useCdcDatabaseDestinationSaveMutation } from "./cdc-destination.hooks";
import { useCdcKafkaSaveMutation } from "./cdc-kafka.hooks";
import { CdcKafkaFailure } from "../application/cdc-kafka.commands";
import { useCdcSourceSaveMutation } from "./cdc-source.hooks";

type QueryOptionsRecord = {
  queryKey?: readonly unknown[];
  queryFn?: (...args: never[]) => unknown;
  enabled?: boolean;
  staleTime?: number;
  refetchOnMount?: boolean | "always";
};

type MutationOptionsRecord = {
  mutationFn?: (variables?: unknown) => unknown;
  onSuccess?: (data: unknown, variables: unknown) => unknown;
  onError?: (error: unknown) => unknown;
};

const queryClient = {
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  fetchQuery: vi.fn(),
};

let connectorConfigResponse: unknown;
let destinationDraftResponse: unknown;

const connectorsResponse = [
  {
    id: "source-one--sink-one--orders",
    source: { name: "source-one", type: "postgres" },
    destination: { name: "sink-one", type: "clickhouse" },
    topic: "orders",
    status: "running",
  },
  {
    id: "source-one--mirror-one--orders",
    source: { name: "source-one", type: "postgres" },
    destination: { name: "mirror-one", type: "kafka" },
    topic: "orders",
    status: "running",
  },
  {
    id: "source-one--none--none",
    source: { name: "source-one", type: "postgres" },
    destination: null,
    topic: null,
    status: "running",
  },
];

const sourceDetailsResponse = {
  connectorName: "source-one",
  type: "SOURCE",
  status: "RUNNING",
  nodes: [
    {
      id: "source-one",
      label: "Source One",
      kind: "source",
      rawType: "SOURCE",
      layer: "source",
      status: "RUNNING",
      databaseType: "POSTGRESQL",
      ip: null,
      databaseIncludeList: [],
      schemaIncludeList: ["public"],
      tableIncludeList: ["public.orders"],
      topics: ["source-one.public.orders"],
    },
  ],
  edges: [],
};

function getQueryOptions(index = 0) {
  return useQueryMock.mock.calls[index]?.[0] as QueryOptionsRecord;
}

function getLastMutationOptions() {
  return useMutationMock.mock.calls[
    useMutationMock.mock.calls.length - 1
  ]?.[0] as MutationOptionsRecord;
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
      getCdcConnectorConfigMock,
      testCdcDatabaseConnectionMock,
      testCdcKafkaConnectionMock,
      createCdcSourceConnectorMock,
      saveCdcDatabaseDestinationMock,
      saveCdcKafkaConnectorMock,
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
      if (options.queryKey?.[1] === "source-draft") {
        return { data: connectorConfigResponse, isLoading: false };
      }
      if (options.queryKey?.[1] === "destination-draft") {
        return { data: destinationDraftResponse, isLoading: false };
      }
      if (options.queryKey?.[1] === "connector-details") {
        return { data: sourceDetailsResponse, isLoading: false };
      }
      return { data: undefined, isLoading: false };
    });
    connectorConfigResponse = undefined;
    destinationDraftResponse = undefined;

    useMutationMock.mockImplementation((options: MutationOptionsRecord) => ({
      ...options,
      isPending: false,
      mutateAsync: vi.fn(async (variables: unknown) =>
        options.mutationFn ? options.mutationFn(variables) : undefined
      ),
    }));
  });

  it("enables detail queries only for usable names", () => {
    renderHook(() => useCdcConnectors());
    renderHook(() => useCdcConnectorDetails({ connector: "", connectUrl: "" }));
    renderHook(() => useCdcConnectorDetails({ connector: "source-one", connectUrl: "" }, false));

    expect(getQueryOptions(0).queryKey).toEqual(["cdc", "connectors"]);
    expect(getQueryOptions(1).enabled).toBe(false);
    expect(getQueryOptions(2).enabled).toBe(false);
  });

  it("keeps save mutations pending while refreshing the connector list and lineage", async () => {
    vi.useFakeTimers();
    const hooks = [
      useCdcDatabaseDestinationSaveMutation,
      useCdcSourceSaveMutation,
      useCdcKafkaSaveMutation,
    ];

    for (const hook of hooks) {
      useMutationMock.mockClear();
      renderHook(() => hook());
      const options = getLastMutationOptions();
      if (!options.onSuccess) throw new Error("Save mutation success callback is missing");

      const pending = options.onSuccess(undefined, { mode: "update" });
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

  it("stops Kafka confirmation through AbortSignal and refreshes after an uncertain outcome", async () => {
    let finishSave: (() => void) | undefined;
    saveCdcKafkaConnectorMock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishSave = resolve;
        })
    );
    const hook = renderHook(() => useCdcKafkaSaveMutation());
    const options = getLastMutationOptions();
    const pending = hook.result.current.mutateAsync({
      mode: "create",
      name: "mirror-one",
      settings: {},
      secretIntents: {
        "target.cluster.sasl.password": { kind: "unchanged" },
        "target.cluster.ssl.truststore.password": { kind: "unchanged" },
        "target.cluster.ssl.keystore.password": { kind: "unchanged" },
        "target.cluster.ssl.key.password": { kind: "unchanged" },
      },
    });
    const signal = saveCdcKafkaConnectorMock.mock.calls[0]?.[1] as AbortSignal;
    expect(signal.aborted).toBe(false);
    act(() => hook.result.current.stopConfirmation());
    expect(signal.aborted).toBe(true);
    finishSave?.();
    await pending;

    if (!options.onError) throw new Error("Kafka mutation error callback is missing");
    await options.onError(new CdcKafkaFailure("timeout", "Not confirmed"));
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connectors"],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cdc", "connector-details"],
    });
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
    expect(toastErrorMock).toHaveBeenCalledWith("Database port must be between 1 and 65535.");

    act(() => result.current.updateConfig("database.port", "5432"));
    testCdcDatabaseConnectionMock.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await result.current.runConnectionTest();
    });

    expect(result.current.databaseConnectionStatus).toBe("connected");
    expect(result.current.databaseConnectionFieldsFilled).toBe(true);
    expect(result.current.isFormComplete).toBe(true);
    expect(result.current.databaseOptions).toHaveLength(5);

    act(() => result.current.updateConfig("database.password", "rotated-secret"));
    expect(result.current.databaseConnectionStatus).toBe("idle");
    await act(async () => {
      await result.current.runConnectionTest();
    });
    expect(result.current.databaseConnectionStatus).toBe("connected");

    act(() => result.current.handleNext());
    expect(result.current.step).toBe(2);
    act(() => result.current.setStep(4));
    act(() => result.current.handleNext());
    expect(result.current.showPreview).toBe(true);

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(createCdcSourceConnectorMock).toHaveBeenCalledWith({
      mode: "create",
      name: "source-aware",
      databaseType: "POSTGRESQL",
      settings: expect.objectContaining({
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

    expect(uploadCdcSslFileMock).toHaveBeenCalledWith({
      file: sslFile,
      target: "POSTGRESQL",
      signal: undefined,
    });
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
      mode: "create",
      name: "postgres-ssl-source",
      databaseType: "POSTGRESQL",
      settings: expect.objectContaining({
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

  it("hydrates database-aware source edit data from a cached response", async () => {
    const editConfig = {
      name: "mysql-source",
      databaseType: "MYSQL" as const,
      settings: {
        "connector.class": "io.debezium.connector.mysql.MySqlConnector",
        "tasks.max": "1",
        "database.hostname": "mysql.internal",
        "database.port": "3306",
        "database.user": "cdc",
        "database.include.list": "orders",
        "table.include.list": "orders.items",
        "snapshot.mode": "initial",
      },
      retainedPassword: "stored-secret",
    };
    connectorConfigResponse = editConfig;
    const hook = renderHook(() =>
      useDatabaseAwareSourceConnectorModal({
        open: true,
        onOpenChange: vi.fn(),
        editConnectorName: "mysql-source",
      })
    );

    await waitFor(() => expect(hook.result.current.databaseType).toBe("MYSQL"));
    expect(hook.result.current.config.name).toBe("mysql-source");
    expect(hook.result.current.config["database.password"]).toBeUndefined();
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

    await act(async () => {
      await hook.result.current.handleCreate();
    });
    expect(createCdcSourceConnectorMock).toHaveBeenCalledWith({
      mode: "update",
      name: "mysql-source",
      databaseType: "MYSQL",
      retainedPassword: "stored-secret",
      settings: expect.not.objectContaining({ "database.password": expect.anything() }),
    });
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
    destinationDraftResponse = {
      kind: "database",
      name: editConfig.name,
      databaseType: "POSTGRESQL",
      retainedPassword: "secret",
      settings: {
        "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
        "tasks.max": "1",
        "source.connector.name": "source-one",
        topics: "source-one.public.orders",
        "connection.username": "sink",
        "database.host": "target.internal",
        "database.port": "5432",
        "database.name": "warehouse",
        "table.name.format": "public.orders",
        "insert.mode": "upsert",
        "destination.type": "database",
      },
    };
    hook.rerender();

    await waitFor(() => expect(hook.result.current.databaseType).toBe("POSTGRESQL"));
    expect(hook.result.current.config["connection.password"]).toBeUndefined();
    expect(hook.result.current.connectionStatus).toBe("idle");
    expect(hook.result.current.stepCompletion[1]).toBe(false);
    expect(hook.result.current.isFormComplete).toBe(false);

    await act(async () => {
      await hook.result.current.runConnectionTest();
    });
    expect(hook.result.current.connectionStatus).toBe("connected");
    expect(hook.result.current.stepCompletion[1]).toBe(true);
    expect(hook.result.current.isFormComplete).toBe(true);

    await act(async () => {
      await hook.result.current.handleCreate();
    });
    expect(saveCdcDatabaseDestinationMock).toHaveBeenCalledWith({
      mode: "update",
      name: "postgres-sink",
      databaseType: "POSTGRESQL",
      retainedPassword: "secret",
      settings: expect.not.objectContaining({ "connection.password": expect.anything() }),
    });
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
        "target.cluster.security.protocol": "SASL_PLAINTEXT",
        "target.cluster.sasl.mechanism": "PLAIN",
        "target.cluster.sasl.username": "reader",
        "target.cluster.alias": "target",
        "key.converter": "org.apache.kafka.connect.json.JsonConverter",
        "value.converter": "org.apache.kafka.connect.json.JsonConverter",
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
    destinationDraftResponse = {
      kind: "kafka",
      name: editConfig.name,
      settings: editConfig.config,
      retainedSecrets: { "target.cluster.sasl.password": "stored-sasl" },
    };
    hook.rerender();

    await waitFor(() => expect(hook.result.current.isKafkaDestination).toBe(true));
    expect(hook.result.current.config["target.cluster.sasl.password"]).toBeUndefined();
    expect(hook.result.current.kafkaConnectionStatus).toBe("idle");
    expect(hook.result.current.stepCompletion[1]).toBe(false);

    await act(async () => {
      await hook.result.current.runKafkaConnectionTest();
    });
    expect(hook.result.current.kafkaConnectionStatus).toBe("connected");
    expect(hook.result.current.stepCompletion[1]).toBe(true);

    await act(async () => {
      await hook.result.current.handleCreate();
    });
    expect(saveCdcKafkaConnectorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "update",
        name: "mirror-sink",
        retainedSecrets: { "target.cluster.sasl.password": "stored-sasl" },
        secretIntents: expect.objectContaining({
          "target.cluster.sasl.password": { kind: "unchanged" },
        }),
        settings: expect.not.objectContaining({
          "target.cluster.sasl.password": expect.anything(),
        }),
      }),
      expect.any(AbortSignal)
    );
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
    expect(saveCdcDatabaseDestinationMock).toHaveBeenCalledWith({
      mode: "create",
      name: "postgres-sink",
      databaseType: "POSTGRESQL",
      settings: expect.objectContaining({
        "database.host": "target.internal",
        "database.schema": "public",
        "table.name.format": "orders",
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
    expect(uploadCdcSslFileMock).toHaveBeenCalledWith({
      file: sslFile,
      target: "POSTGRESQL",
      signal: undefined,
    });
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
    expect(saveCdcDatabaseDestinationMock).toHaveBeenCalledWith({
      mode: "create",
      name: "postgres-ssl-sink",
      databaseType: "POSTGRESQL",
      settings: expect.objectContaining({
        sslMode: "verify-full",
        sslRootCert: "/data/ssl/db/postgresql-ssl/uploaded-ca.crt",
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
      expect(uploadCdcSslFileMock).toHaveBeenLastCalledWith({
        file: upload.file,
        target: "CLICKHOUSE",
        signal: undefined,
      });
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
    expect(saveCdcDatabaseDestinationMock).toHaveBeenCalledWith({
      mode: "create",
      name: "clickhouse-sink",
      databaseType: "CLICKHOUSE",
      settings: expect.objectContaining({
        "clickhouse.target.table": "orders",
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
    expect(uploadCdcSslFileMock).toHaveBeenCalledWith({
      file: truststoreFile,
      target: "KAFKA_TARGET",
      signal: undefined,
    });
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

    act(() =>
      result.current.updateConfig("target.cluster.bootstrap.servers", "broker-two.internal:9092")
    );
    expect(result.current.kafkaConnectionStatus).toBe("idle");
    await act(async () => {
      await result.current.runKafkaConnectionTest();
    });
    expect(result.current.kafkaConnectionStatus).toBe("connected");

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(saveCdcKafkaConnectorMock).toHaveBeenCalledWith(
      {
        mode: "create",
        name: "mirror-one",
        connectUrl: undefined,
        sourceDatabaseType: "POSTGRESQL",
        sourceTable: "public.orders",
        settings: expect.objectContaining({
          "target.cluster.bootstrap.servers": "broker-two.internal:9092",
        }),
        secretIntents: expect.any(Object),
      },
      expect.any(AbortSignal)
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps an unconfirmed Kafka create from being submitted twice", async () => {
    const { result } = renderHook(() =>
      useDatabaseAwareDestinationConnectorModal({ open: true, onOpenChange: vi.fn() })
    );
    act(() => {
      result.current.selectDestinationType("kafka");
      result.current.updateConfig("source.connector.name", "source-one");
      result.current.updateConfig("topics", "source-one.public.orders");
      result.current.updateConfig("name", "mirror-timeout");
      result.current.updateConfig("target.cluster.bootstrap.servers", "broker.internal:9092");
    });
    await act(async () => {
      await result.current.runKafkaConnectionTest();
    });
    expect(result.current.isFormComplete).toBe(true);
    saveCdcKafkaConnectorMock.mockRejectedValueOnce(
      new CdcKafkaFailure(
        "timeout",
        "Kafka connector was submitted but not confirmed within 60 seconds."
      )
    );

    await act(async () => {
      await result.current.handleCreate();
    });
    expect(result.current.kafkaSubmissionUnconfirmed).toBe(true);
    expect(toastErrorMock).toHaveBeenCalledWith("Kafka connector submitted but not confirmed", {
      description: "Check the connector list before creating it again.",
    });
    await act(async () => {
      await result.current.handleCreate();
    });
    expect(saveCdcKafkaConnectorMock).toHaveBeenCalledTimes(1);
  });
});
