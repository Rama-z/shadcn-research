import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  checkCdcPublicationAvailability,
  checkCdcSlotAvailability,
  createCdcSinkConnector,
  createCdcSourceConnector,
  createCdcKafkaConnector,
  deleteCdcConnector,
  pauseCdcConnector,
  restartCdcConnector,
  resumeCdcConnector,
  testCdcDatabaseConnection,
  testCdcKafkaConnection,
  uploadCdcSslFile,
  updateCdcKafkaConnector,
  updateCdcSinkConnector,
  updateCdcSourceConnector,
} from "./cdc.api";
import {
  ADD_CONNECTOR_STEPS,
  ADD_DESTINATION_DATABASE_STEPS,
  ADD_DESTINATION_KAFKA_STEPS,
  CLICKHOUSE_DESTINATION_DEFAULTS,
  DATABASE_AWARE_DESTINATION_STEPS,
  DATABASE_AWARE_KAFKA_STEPS,
  DESTINATION_DATABASE_PROFILES,
  INITIAL_CONNECTOR_FORM,
  INITIAL_DESTINATION_FORM,
  KAFKA_DESTINATION_DEFAULTS,
  MARIADB_DESTINATION_DEFAULTS,
  MYSQL_DESTINATION_DEFAULTS,
  ORACLE_DESTINATION_DEFAULTS,
  POSTGRES_DESTINATION_DEFAULTS,
  SOURCE_DATABASE_DEFAULTS,
  SOURCE_DATABASE_PROFILES,
  SQLSERVER_DESTINATION_DEFAULTS,
} from "./cdc.constant";
import {
  DATABASE_DESTINATION_CONFIG_STEPS,
  getCdcCreationErrorDetails,
  KAFKA_DESTINATION_CONFIG_STEPS,
  SOURCE_CONFIG_STEPS,
} from "./cdc-error";
import {
  cdcConnectorConfigQueryOptions,
  cdcConnectorDetailsQueryOptions,
  cdcConnectorStatusQueryOptions,
  cdcConnectorsQueryOptions,
  cdcKeys,
} from "./cdc.query";
import type {
  AddDestinationConnectorModalProps,
  DatabaseAwareDestinationModalProps,
  DatabaseAwareSourceModalProps,
  DestinationDatabaseType,
  DestinationFormState,
  DestinationStepKey,
  DestinationType,
  SourceDatabaseType,
  SourceStepKey,
  TAddConnectorModalProps,
  TCdcAvailabilityStatus,
  TConnectorFormState,
  TDatabaseConnectionStatus,
  TCdcConnectorConfigParams,
  TCdcConnectorDetailsParams,
  TCdcConnectorStatusParams,
  TCdcSslField,
  TCdcSslUploadTarget,
} from "./cdc.types";

export function useCdcConnectors() {
  return useQuery(cdcConnectorsQueryOptions());
}

export function useCdcConnectorDetails(params: TCdcConnectorDetailsParams, enabled = true) {
  return useQuery({
    ...cdcConnectorDetailsQueryOptions(params),
    enabled: enabled && Boolean(params.connector.trim()),
  });
}

export function useCdcConnectorConfig(params: TCdcConnectorConfigParams, enabled = true) {
  return useQuery({
    ...cdcConnectorConfigQueryOptions(params),
    enabled: enabled && Boolean(params.name.trim()),
  });
}

export function useCdcConnectorStatus(params: TCdcConnectorStatusParams, enabled = true) {
  return useQuery({
    ...cdcConnectorStatusQueryOptions(params),
    enabled: enabled && Boolean(params.name.trim()),
  });
}

export function useCdcConnectionTestMutation() {
  return useMutation({
    mutationFn: testCdcDatabaseConnection,
  });
}

export function useCdcKafkaConnectionTestMutation() {
  return useMutation({
    mutationFn: testCdcKafkaConnection,
  });
}

export function useCdcSslUploadMutation() {
  return useMutation({
    mutationFn: ({ file, target }: { file: File; target: TCdcSslUploadTarget }) =>
      uploadCdcSslFile(file, target),
  });
}

export function useCdcSinkConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCdcSinkConnector,
    onSuccess: () => invalidateCdcConnectorListAndLineageAfterSave(queryClient),
  });
}

export function useCdcSourceConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCdcSourceConnector,
    onSuccess: () => invalidateCdcConnectorListAndLineageAfterSave(queryClient),
  });
}

export function useCdcKafkaConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCdcKafkaConnector,
    onSuccess: (_, variables) =>
      waitForCdcKafkaConnectorInTable(queryClient, variables.name).then(() =>
        invalidateCdcConnectorLineage(queryClient)
      ),
  });
}

export function useUpdateCdcSourceConnectorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, config }: { name: string; config: Record<string, string> }) =>
      updateCdcSourceConnector(name, config),
    onSuccess: () => invalidateCdcConnectorListAndLineageAfterSave(queryClient),
  });
}

export function useUpdateCdcSinkConnectorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, config }: { name: string; config: Record<string, string> }) =>
      updateCdcSinkConnector(name, config),
    onSuccess: () => invalidateCdcConnectorListAndLineageAfterSave(queryClient),
  });
}

export function useUpdateCdcKafkaConnectorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      name,
      config,
      connectUrl,
    }: {
      name: string;
      config: Record<string, string | boolean>;
      connectUrl?: string;
    }) => updateCdcKafkaConnector(name, config, connectUrl),
    onSuccess: () => invalidateCdcConnectorListAndLineageAfterSave(queryClient),
  });
}

export function usePauseCdcConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pauseCdcConnector,
    onSuccess: (_, variables) => invalidateCdcConnectorQueries(queryClient, variables.name),
  });
}

export function useResumeCdcConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resumeCdcConnector,
    onSuccess: (_, variables) => invalidateCdcConnectorQueries(queryClient, variables.name),
  });
}

export function useRestartCdcConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: restartCdcConnector,
    onSuccess: (_, variables) => invalidateCdcConnectorQueries(queryClient, variables.name),
  });
}

export function useDeleteCdcConnectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCdcConnector,
    onSuccess: (_, variables) => invalidateCdcConnectorQueries(queryClient, variables.name),
  });
}

async function invalidateCdcConnectorQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  name: string
) {
  await Promise.all([
    invalidateCdcConnectorListAndLineage(queryClient),
    queryClient.invalidateQueries({ queryKey: cdcKeys.connectorStatuses(name) }),
  ]);
}

function invalidateCdcConnectorListAndLineage(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: cdcKeys.connectors() }),
    invalidateCdcConnectorLineage(queryClient),
  ]);
}

async function invalidateCdcConnectorListAndLineageAfterSave(
  queryClient: ReturnType<typeof useQueryClient>
) {
  // Keep the save mutation pending while the backend finishes publishing the
  // new connector relationship, then refresh the table and lineage together.
  await wait(1000);
  await invalidateCdcConnectorListAndLineage(queryClient);
}

async function waitForCdcKafkaConnectorInTable(
  queryClient: ReturnType<typeof useQueryClient>,
  connectorName: string
) {
  const expectedName = connectorName.trim();

  while (true) {
    try {
      const tableResponse = await queryClient.fetchQuery({
        ...cdcConnectorsQueryOptions(),
        staleTime: 0,
      });
      const connectorWasAdded = tableResponse.data.content.some(
        (row) => row.destinationConnectorName.trim() === expectedName
      );

      if (connectorWasAdded) return;
    } catch {
      // Keep polling when the table request itself fails as well.
    }

    await wait(1000);
  }
}

function invalidateCdcConnectorLineage(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: cdcKeys.connectorDetailsAll() });
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

type TCdcCreationErrorHandler = (
  error: unknown,
  fallback: string,
  stepByConfigKey: Record<string, string>
) => void;

export function useAddConnectorModal(
  { onOpenChange }: TAddConnectorModalProps,
  onCreationError: TCdcCreationErrorHandler
) {
  const [step, setStep] = useState(1);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [databaseConnectionStatus, setDatabaseConnectionStatus] =
    useState<TDatabaseConnectionStatus>("idle");
  const [showDatabasePassword, setShowDatabasePassword] = useState(false);
  const [connectorForm, setConnectorForm] = useState<TConnectorFormState>(INITIAL_CONNECTOR_FORM);
  const connectionTestMutation = useCdcConnectionTestMutation();
  const sourceConnectorMutation = useCdcSourceConnectorMutation();
  const databaseConnectionFieldsFilled = [
    connectorForm.step2.databaseHostname,
    connectorForm.step2.databasePort,
    connectorForm.step2.databaseUsername,
    connectorForm.step2.databasePassword,
    connectorForm.step2.databaseName,
  ].every((value) => value.trim().length > 0);
  const nextDisabled = step === 2 && databaseConnectionStatus !== "connected";

  const updateStepField = <Step extends keyof TConnectorFormState>(
    stepKey: Step,
    field: keyof TConnectorFormState[Step],
    value: string
  ) => {
    if (stepKey === "step2" && databaseConnectionStatus !== "idle") {
      setDatabaseConnectionStatus("idle");
    }

    setConnectorForm((previousForm) => ({
      ...previousForm,
      [stepKey]: {
        ...previousForm[stepKey],
        [field]: value,
      },
    }));
  };

  const resetForm = () => {
    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setDatabaseConnectionStatus("idle");
    setShowDatabasePassword(false);
    setConnectorForm(INITIAL_CONNECTOR_FORM);
  };

  const handleOpenChange = (isOpen: boolean) => onOpenChange(isOpen);

  const handleNext = () => {
    if (step === ADD_CONNECTOR_STEPS.length) {
      setShowPreview(true);
      return;
    }

    setStep((currentStep) => Math.min(ADD_CONNECTOR_STEPS.length, currentStep + 1));
  };
  const handleBack = () => setStep((currentStep) => Math.max(1, currentStep - 1));

  const handleRunConnectionTest = async () => {
    const port = Number(connectorForm.step2.databasePort);

    if (!Number.isFinite(port)) {
      setDatabaseConnectionStatus("failed");
      toast.error("Database port must be a valid number");
      return;
    }

    setDatabaseConnectionStatus("testing");

    try {
      await connectionTestMutation.mutateAsync({
        type: connectorForm.step1.databaseType,
        host: connectorForm.step2.databaseHostname,
        port,
        databaseName: connectorForm.step2.databaseName,
        username: connectorForm.step2.databaseUsername,
        password: connectorForm.step2.databasePassword,
      });

      setDatabaseConnectionStatus("connected");
      toast.success("Database connection test succeeded");
    } catch (error) {
      setDatabaseConnectionStatus("failed");
      toast.error(error instanceof Error ? error.message : "Database connection test failed");
    }
  };

  const handleCreateNow = async () => {
    try {
      await sourceConnectorMutation.mutateAsync({
        name: connectorForm.step1.connectorName,
        config: {
          "connector.class": getSourceConnectorClass(connectorForm.step1.databaseType),
          "tasks.max": connectorForm.step1.taskMax,
          "database.hostname": connectorForm.step2.databaseHostname,
          "database.port": connectorForm.step2.databasePort,
          "database.user": connectorForm.step2.databaseUsername,
          "database.password": connectorForm.step2.databasePassword,
          "database.dbname": connectorForm.step2.databaseName,
          "schema.include.list": connectorForm.step3.schemaIncludeList,
          "table.include.list": connectorForm.step3.tableIncludeList,
          "snapshot.include.collection.list": connectorForm.step3.snapshotIncludeCollectionList,
          "snapshot.mode": connectorForm.step4.snapshotMode,
          "slot.name": connectorForm.step4.slotName,
          "publication.name": connectorForm.step4.publicationName,
          "plugin.name": connectorForm.step4.pluginName,
          "tombstones.on.delete": connectorForm.step4.tombstonesOnDelete,
        },
      });

      toast.success("Source connector created successfully");
      resetForm();
      handleOpenChange(false);
    } catch (error) {
      onCreationError(error, "Failed to create source connector", SOURCE_CONFIG_STEPS);
    }
  };

  return {
    step,
    setStep,
    showPreview,
    setShowPreview,
    confirmationOpen,
    setConfirmationOpen,
    databaseConnectionStatus,
    showDatabasePassword,
    setShowDatabasePassword,
    connectorForm,
    sourceConnectorMutation,
    databaseConnectionFieldsFilled,
    nextDisabled,
    updateStepField,
    resetForm,
    handleOpenChange,
    handleNext,
    handleBack,
    handleRunConnectionTest,
    handleCreateNow,
  };
}

export function useAddDestinationConnectorModal(
  { onOpenChange }: AddDestinationConnectorModalProps,
  onCreationError: TCdcCreationErrorHandler
) {
  const [step, setStep] = useState(1);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [databaseConnectionStatus, setDatabaseConnectionStatus] =
    useState<TDatabaseConnectionStatus>("idle");
  const [kafkaConnectionStatus, setKafkaConnectionStatus] =
    useState<TDatabaseConnectionStatus>("idle");
  const [form, setForm] = useState<DestinationFormState>(INITIAL_DESTINATION_FORM);
  const connectionTestMutation = useCdcConnectionTestMutation();
  const { data: cdcConnectorsData } = useCdcConnectors();
  const sinkConnectorMutation = useCdcSinkConnectorMutation();
  const kafkaConnectorMutation = useCdcKafkaConnectorMutation();

  const steps = useMemo(
    () =>
      form.destinationType === "kafka"
        ? ADD_DESTINATION_KAFKA_STEPS
        : ADD_DESTINATION_DATABASE_STEPS,
    [form.destinationType]
  );
  const sourceOptions = useMemo(() => {
    const sourceNames = new Set<string>();

    return (cdcConnectorsData?.data.content ?? []).flatMap((connector) => {
      const sourceName = connector.sourceConnectorName.trim();

      if (!sourceName || sourceName === "-" || sourceNames.has(sourceName)) {
        return [];
      }

      sourceNames.add(sourceName);
      return [{ value: sourceName, label: sourceName }];
    });
  }, [cdcConnectorsData?.data.content]);
  const shouldLoadSourceDetails =
    form.destinationType === "database" && step === 4 && Boolean(form.sourceName.trim());
  const { data: sourceDetailsData, isLoading: isLoadingSourceDetails } = useCdcConnectorDetails(
    { connector: form.sourceName, connectUrl: "" },
    shouldLoadSourceDetails
  );
  const selectedSourceNode = useMemo(() => {
    const nodes = sourceDetailsData?.data?.nodes ?? [];

    return (
      nodes.find((node) => node.id === form.sourceName) ??
      nodes.find((node) => node.type.toUpperCase() === "SOURCE")
    );
  }, [form.sourceName, sourceDetailsData?.data?.nodes]);
  const sourceTableOptions = useMemo(
    () => toSelectOptions(selectedSourceNode?.tableIncludeList),
    [selectedSourceNode?.tableIncludeList]
  );
  const sourceTopicOptions = useMemo(
    () => toSelectOptions(selectedSourceNode?.topics),
    [selectedSourceNode?.topics]
  );
  const databaseConnectionFieldsFilled = isDatabaseConnectionFormFilled(form);
  const kafkaConnectionFieldsFilled = isKafkaConnectionFormFilled(form);
  const nextDisabled =
    (step === 2 &&
      form.destinationType === "database" &&
      (!databaseConnectionFieldsFilled || databaseConnectionStatus !== "connected")) ||
    (step === 2 &&
      form.destinationType === "kafka" &&
      (!kafkaConnectionFieldsFilled || kafkaConnectionStatus !== "connected"));

  const updateField = <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => {
    setForm((previousForm) => ({ ...previousForm, [field]: value }));
  };

  const handleSourceNameChange = (sourceName: string) => {
    setForm((previousForm) => ({
      ...previousForm,
      sourceName,
      sourceConnectorName: sourceName,
      sourceTableCollection: "",
      sourceTopic: "",
    }));
  };

  const handleDestinationTypeChange = (value: DestinationType) => {
    setStep(1);
    updateField("destinationType", value);
  };

  const resetForm = () => {
    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setDatabaseConnectionStatus("idle");
    setKafkaConnectionStatus("idle");
    setForm(INITIAL_DESTINATION_FORM);
  };

  const handleOpenChange = (isOpen: boolean) => onOpenChange(isOpen);

  const handleNext = () => {
    if (step === steps.length) {
      setShowPreview(true);
      return;
    }

    setStep((previousStep) => Math.min(steps.length, previousStep + 1));
  };

  const handleBack = () => setStep((previousStep) => Math.max(1, previousStep - 1));

  const handleRunDatabaseConnectionTest = async () => {
    const port = Number(form.destinationDatabasePort);

    if (!Number.isFinite(port)) {
      setDatabaseConnectionStatus("failed");
      toast.error("Database port must be a valid number");
      return;
    }

    setDatabaseConnectionStatus("testing");

    try {
      await connectionTestMutation.mutateAsync({
        type: form.databaseType,
        host: form.destinationDatabaseHost,
        port,
        databaseName: form.destinationDatabaseName,
        username: form.destinationDatabaseUsername,
        password: form.destinationDatabasePassword,
      });

      setDatabaseConnectionStatus("connected");
      toast.success("Database connection test succeeded");
    } catch (error) {
      setDatabaseConnectionStatus("failed");
      toast.error(error instanceof Error ? error.message : "Database connection test failed");
    }
  };

  const handleCreateNow = async () => {
    try {
      if (form.destinationType === "database") {
        await sinkConnectorMutation.mutateAsync({
          name: form.destinationConnectorName,
          config: {
            "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
            "tasks.max": form.taskMax,
            topics: form.sourceTopic,
            topic2TableMap: `${form.sourceTopic}=${form.databaseTargetTableName}`,
            hostname: form.destinationDatabaseHost,
            port: form.destinationDatabasePort,
            ssl: "false",
            database: form.destinationDatabaseName,
            username: form.destinationDatabaseUsername,
            password: form.destinationDatabasePassword,
            exactlyOnce: "false",
            "errors.retry.timeout": "60",
            "key.converter": form.databaseKeyConverter,
            "key.converter.schemas.enable": "false",
            "value.converter": form.databaseConverter,
            "value.converter.schemas.enable": "false",
            transforms: "unwrap",
            "transforms.unwrap.type": form.databaseDestinationTransformMode,
            "transforms.unwrap.drop.tombstones": "true",
            "transforms.unwrap.delete.handling.mode": form.databaseDeleteTombstoneHandling,
            "transforms.unwrap.add.fields": "op,table,source.ts_ms",
            clickhouseSettings: "async_insert=1,wait_for_async_insert=1",
          },
        });
      } else {
        await kafkaConnectorMutation.mutateAsync({
          name: form.kafkaConnectorName,
          config: {
            "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
            "tasks.max": form.kafkaTaskMax,
            "source.connector.name": form.sourceConnectorName,
            "source.db.type": form.sourceDbType,
            "source.table.collection": form.sourceTableCollection,
            topics: form.sourceTopic,
            "target.cluster.alias": form.kafkaTargetClusterAlias,
            "target.cluster.bootstrap.servers": form.kafkaBootstrapServers,
            "connect.host": form.kafkaConnectHost,
            "connect.port": form.kafkaConnectPort,
            "replication.policy.class": form.kafkaReplicationPolicyClass,
            "emit.heartbeats.enabled": form.kafkaEmitHeartbeatsEnabled,
            "refresh.topics.enabled": form.kafkaRefreshTopicEnabled,
            "refresh.topics.interval.seconds": form.kafkaRefreshTopicsInterval,
            "sync.topic.configs.enabled": form.kafkaSyncTopicConfigsEnabled,
            "sync.topic.acls.enabled": form.kafkaSyncTopicAclsEnabled,
            "errors.log.enable": form.kafkaErrorLogEnable,
            "errors.tolerance": form.kafkaErrorTolerance,
            "raw.advanced.config": form.kafkaRawAdvancedConfig,
            "output.format": form.kafkaOutputFormat,
            "key.converter": form.kafkaKeyConverter,
            "value.converter": form.kafkaValueConverter,
            "value.converter.schemas.enable": form.kafkaValueConverterSchemaEnable,
            "security.mode": form.kafkaSecurityMode,
            "sasl.mechanism": form.kafkaSaslMechanism,
            "sasl.username": form.kafkaSaslUsername,
            "sasl.password": form.kafkaSaslPassword,
            "sasl.jaas.config": form.kafkaSaslJaasConfig,
            "ssl.truststore.location": form.kafkaSslTruststoreLocation,
            "ssl.truststore.type": form.kafkaSslTruststoreType,
            "ssl.use.client.certificate": form.kafkaUseClientCertificate,
            "ssl.keystore.location": form.kafkaSslKeystoreLocation,
            "ssl.keystore.password": form.kafkaSslKeystorePassword,
            "ssl.key.password": form.kafkaSslKeyPassword,
            "ssl.endpoint.identification.algorithm": form.kafkaSslEndpointIdentificationAlgorithm,
          },
        });
      }

      toast.success(
        form.destinationType === "database"
          ? "Sink connector created successfully"
          : "Kafka destination connector created successfully"
      );
      setConfirmationOpen(false);
      resetForm();
      handleOpenChange(false);
    } catch (error) {
      onCreationError(
        error,
        form.destinationType === "database"
          ? "Failed to create sink connector"
          : "Failed to create Kafka destination connector",
        form.destinationType === "database"
          ? DATABASE_DESTINATION_CONFIG_STEPS
          : KAFKA_DESTINATION_CONFIG_STEPS
      );
    }
  };

  return {
    step,
    showPreview,
    setShowPreview,
    confirmationOpen,
    setConfirmationOpen,
    databaseConnectionStatus,
    setDatabaseConnectionStatus,
    kafkaConnectionStatus,
    setKafkaConnectionStatus,
    form,
    sinkConnectorMutation,
    kafkaConnectorMutation,
    steps,
    sourceOptions,
    sourceTableOptions,
    sourceTopicOptions,
    isLoadingSourceDetails,
    databaseConnectionFieldsFilled,
    kafkaConnectionFieldsFilled,
    nextDisabled,
    updateField,
    handleSourceNameChange,
    handleDestinationTypeChange,
    resetForm,
    handleOpenChange,
    handleNext,
    handleBack,
    handleRunDatabaseConnectionTest,
    handleCreateNow,
    primaryButtonLabel: "Next",
  };
}

function getSourceConnectorClass(databaseType: string) {
  if (databaseType === "MYSQL") return "io.debezium.connector.mysql.MySqlConnector";
  if (databaseType === "MARIADB") return "io.debezium.connector.mariadb.MariaDbConnector";
  if (databaseType === "SQLSERVER") return "io.debezium.connector.sqlserver.SqlServerConnector";
  if (databaseType === "ORACLEDB") return "io.debezium.connector.oracle.OracleConnector";

  return "io.debezium.connector.postgresql.PostgresConnector";
}

function hasValue(value: string) {
  return value.trim().length > 0;
}

function isDatabaseConnectionFormFilled(form: DestinationFormState) {
  return [
    form.destinationDatabaseHost,
    form.destinationDatabasePort,
    form.destinationDatabaseName,
    form.destinationDatabaseUsername,
    form.destinationDatabasePassword,
    form.destinationDatabaseSchema,
  ].every(hasValue);
}

function isKafkaConnectionFormFilled(form: DestinationFormState) {
  return [
    form.kafkaDestinationTargetName,
    form.kafkaConnectorName,
    form.kafkaConnectHost,
    form.kafkaConnectPort,
    form.kafkaTargetClusterAlias,
    form.kafkaBootstrapServers,
  ].every(hasValue);
}

function toSelectOptions(values: string[] | undefined) {
  return (values ?? []).map((value) => ({ value, label: value }));
}

export function useDatabaseAwareSourceConnectorModal({
  open,
  onOpenChange,
  editConnectorName,
}: DatabaseAwareSourceModalProps) {
  const [databaseType, setDatabaseType] = useState<SourceDatabaseType | "">("");
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<Record<string, string>>({});
  const [initialConfig, setInitialConfig] = useState<Record<string, string>>({});
  const [existingDatabasePassword, setExistingDatabasePassword] = useState("");
  const [databaseConnectionStatus, setDatabaseConnectionStatus] =
    useState<TDatabaseConnectionStatus>("idle");
  const [showPreview, setShowPreview] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const connectionTestMutation = useCdcConnectionTestMutation();
  const sslUploadMutation = useCdcSslUploadMutation();
  const sourceConnectorMutation = useCdcSourceConnectorMutation();
  const updateSourceConnectorMutation = useUpdateCdcSourceConnectorMutation();
  const [isUploadingSslFile, setIsUploadingSslFile] = useState(false);
  const { data: editConfigData } = useCdcConnectorConfig(
    { name: editConnectorName ?? "", connectUrl: "" },
    open && Boolean(editConnectorName)
  );
  // Keep this separate from the query's cached data so a cached response on the
  // first render still hydrates the edit form.
  const [loadedEditConfig, setLoadedEditConfig] = useState<typeof editConfigData>();

  if (open && editConfigData && editConfigData !== loadedEditConfig) {
    const type = getSourceDatabaseTypeFromClass(editConfigData.config["connector.class"]);
    const existingPassword = editConfigData.config["database.password"] ?? "";

    setLoadedEditConfig(editConfigData);
    setDatabaseType(type);
    setExistingDatabasePassword(existingPassword);
    const editSourceConfig: Record<string, string> = {
      ...editConfigData.config,
      name: editConfigData.name,
    };
    if (type === "POSTGRESQL" && !editSourceConfig["publication.autocreate.mode"]) {
      editSourceConfig["publication.autocreate.mode"] = "filtered";
    }
    setConfig(editSourceConfig);
    setInitialConfig(editSourceConfig);
    setDatabaseConnectionStatus("idle");
    setStep(1);
  } else if (!open && loadedEditConfig) {
    setLoadedEditConfig(undefined);
    setExistingDatabasePassword("");
    setInitialConfig({});
  }

  const profile = databaseType ? SOURCE_DATABASE_PROFILES[databaseType] : undefined;
  const steps = profile?.steps ?? SOURCE_DATABASE_PROFILES.POSTGRESQL.steps;
  const activeStep = steps[step - 1];
  const availabilityCheckEnabled =
    open && !editConnectorName && databaseType === "POSTGRESQL" && activeStep?.key === "capture";
  const publicationAvailabilityStatus = useCdcAvailabilityStatus(
    config["publication.name"] ?? "",
    availabilityCheckEnabled,
    checkCdcPublicationAvailability
  );
  const slotAvailabilityStatus = useCdcAvailabilityStatus(
    config["slot.name"] ?? "",
    availabilityCheckEnabled,
    checkCdcSlotAvailability
  );
  const hasAvailabilityConflict =
    open &&
    !editConnectorName &&
    databaseType === "POSTGRESQL" &&
    [publicationAvailabilityStatus, slotAvailabilityStatus].includes("unavailable");
  const databasePassword = config["database.password"] || existingDatabasePassword;
  const databaseConnectionFieldsFilled = (
    databaseType === "MYSQL" || databaseType === "MARIADB"
      ? [
          config["database.hostname"],
          config["database.port"],
          config["database.user"],
          databasePassword,
          config["database.include.list"],
        ]
      : databaseType === "SQLSERVER"
        ? [
            config["database.hostname"],
            config["database.port"],
            config["database.user"],
            databasePassword,
            config["database.names"],
          ]
        : databaseType === "ORACLEDB"
          ? [
              config["database.hostname"],
              config["database.port"],
              config["database.user"],
              databasePassword,
              config["database.dbname"],
              config["database.pdb.name"],
            ]
          : [
              config["database.hostname"],
              config["database.port"],
              config["database.user"],
              databasePassword,
              config["database.dbname"],
            ]
  ).every((value) => value?.trim().length);
  const validationConfig = databasePassword
    ? { ...config, "database.password": databasePassword }
    : config;
  const stepCompletion = steps.map((item) => {
    const isComplete = isSourceStepComplete(
      item.key,
      databaseType,
      validationConfig,
      Boolean(editConnectorName)
    );

    if (item.key === "connection") {
      return isComplete && databaseConnectionStatus === "connected";
    }

    if (item.key === "capture" && hasAvailabilityConflict) {
      return false;
    }

    return isComplete;
  });
  const isFormComplete = stepCompletion.every(Boolean);

  const databaseOptions = useMemo(
    () =>
      Object.entries(SOURCE_DATABASE_PROFILES).map(([value, item]) => ({
        value: value as SourceDatabaseType,
        label: item.label,
        icon: item.icon,
        iconColor: item.iconColor,
      })),
    []
  );

  const updateConfig = (key: string, value: string) => {
    if (key.startsWith("database.") && databaseConnectionStatus !== "idle") {
      setDatabaseConnectionStatus("idle");
    }

    setConfig((current) => ({ ...current, [key]: value }));
  };

  const selectDatabase = (value: string) => {
    const selectedType = value as SourceDatabaseType;

    setDatabaseType(selectedType);
    setExistingDatabasePassword("");
    setInitialConfig({});
    setStep(1);
    setConfig({
      ...(SOURCE_DATABASE_DEFAULTS[selectedType] ?? {}),
      "connector.class": getSourceConnectorClass(selectedType),
    });
    setDatabaseConnectionStatus("idle");
  };

  const reset = () => {
    setDatabaseType("");
    setStep(1);
    setConfig({});
    setInitialConfig({});
    setDatabaseConnectionStatus("idle");
    setShowPreview(false);
    setConfirmationOpen(false);
    setExistingDatabasePassword("");
  };

  const runConnectionTest = async () => {
    const port = Number(config["database.port"]);

    if (!Number.isFinite(port)) {
      setDatabaseConnectionStatus("failed");
      toast.error("Database port must be a valid number");
      return;
    }

    setDatabaseConnectionStatus("testing");

    try {
      const sslMode = databaseType === "POSTGRESQL" ? config["database.sslmode"] : undefined;
      const sslEnabled = Boolean(sslMode && sslMode !== "disable");

      await connectionTestMutation.mutateAsync({
        type: databaseType,
        host: config["database.hostname"] ?? "",
        port,
        databaseName:
          databaseType === "MYSQL" || databaseType === "MARIADB"
            ? (config["database.include.list"] ?? "")
            : databaseType === "SQLSERVER"
              ? (config["database.names"] ?? "")
              : (config["database.dbname"] ?? ""),
        username: config["database.user"] ?? "",
        password: databasePassword,
        ...(databaseType === "POSTGRESQL"
          ? {
              ssl: sslEnabled,
              ...(sslEnabled
                ? {
                    sslMode,
                    ...(config["database.sslrootcert"]
                      ? { sslRootCert: config["database.sslrootcert"] }
                      : {}),
                    ...(config["database.sslcert"] ? { sslCert: config["database.sslcert"] } : {}),
                    ...(config["database.sslkey"] ? { sslKey: config["database.sslkey"] } : {}),
                  }
                : {}),
            }
          : {}),
      });
      setDatabaseConnectionStatus("connected");
      toast.success("Database connection test succeeded");
    } catch (error) {
      setDatabaseConnectionStatus("failed");
      toast.error(error instanceof Error ? error.message : "Database connection test failed");
    }
  };

  const uploadSslFile = async (file: File, field: TCdcSslField) => {
    const sourceField = {
      sslRootCert: "database.sslrootcert",
      sslCert: "database.sslcert",
      sslKey: "database.sslkey",
    }[field];

    setIsUploadingSslFile(true);

    try {
      const path = await sslUploadMutation.mutateAsync({ file, target: "POSTGRESQL" });
      setConfig((current) => ({
        ...current,
        [sourceField]: path,
      }));
      setDatabaseConnectionStatus("idle");
      toast.success("SSL file uploaded successfully");
      return path;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload SSL file");
      return undefined;
    } finally {
      setIsUploadingSslFile(false);
    }
  };

  const handleNext = () => {
    if (step === 2 && databaseConnectionStatus !== "connected") {
      toast.error("Run a successful database connection test before continuing");
      return;
    }

    if (step === steps.length && hasAvailabilityConflict) {
      toast.error("Publication name or slot name is already in use");
      return;
    }

    if (step === steps.length) {
      setShowPreview(true);
      return;
    }

    setStep((currentStep) => currentStep + 1);
  };

  const handleCreate = async () => {
    if (!isFormComplete) {
      toast.error("Complete all required fields before creating the source connector");
      return;
    }

    const { name, ...sourceConfig } = config;
    const nextConfig: Record<string, string> = {
      "connector.class": sourceConfig["connector.class"] ?? getSourceConnectorClass(databaseType),
      ...sourceConfig,
    };
    if (databaseType === "POSTGRESQL") {
      nextConfig["publication.autocreate.mode"] =
        nextConfig["publication.autocreate.mode"] ?? "filtered";
    }
    if (databaseType === "POSTGRESQL") {
      const sslMode = nextConfig["database.sslmode"] ?? "disable";
      nextConfig["database.sslmode"] = sslMode;

      if (sslMode === "disable") {
        delete nextConfig["database.sslrootcert"];
        delete nextConfig["database.sslcert"];
        delete nextConfig["database.sslkey"];
      } else {
        for (const key of ["database.sslrootcert", "database.sslcert", "database.sslkey"]) {
          if (!nextConfig[key]?.trim()) delete nextConfig[key];
        }
      }
    }
    if (editConnectorName && !nextConfig["database.password"]) {
      if (existingDatabasePassword) {
        nextConfig["database.password"] = existingDatabasePassword;
      } else {
        delete nextConfig["database.password"];
      }
    }
    delete nextConfig["topic.prefix"];

    try {
      if (editConnectorName) {
        await updateSourceConnectorMutation.mutateAsync({
          name: editConnectorName,
          config: nextConfig,
        });
      } else {
        await sourceConnectorMutation.mutateAsync({ name: name ?? "", config: nextConfig });
      }
      toast.success(
        editConnectorName
          ? "Source connector updated successfully"
          : "Source connector created successfully"
      );
      reset();
      onOpenChange(false);
    } catch (error) {
      const { title, issues } = getCdcCreationErrorDetails(
        error,
        "Failed to create source connector",
        SOURCE_CONFIG_STEPS
      );
      toast.error(title, { description: issues.join("\n") });
    }
  };

  return {
    databaseType,
    step,
    setStep,
    config,
    initialConfig,
    databaseConnectionStatus,
    showPreview,
    setShowPreview,
    confirmationOpen,
    setConfirmationOpen,
    sourceConnectorMutation,
    updateSourceConnectorMutation,
    profile,
    steps,
    activeStep,
    stepCompletion,
    isFormComplete,
    databaseConnectionFieldsFilled,
    uploadSslFile,
    isUploadingSslFile,
    databaseOptions,
    hasAvailabilityConflict,
    publicationAvailabilityStatus,
    slotAvailabilityStatus,
    updateConfig,
    selectDatabase,
    reset,
    runConnectionTest,
    handleNext,
    handleCreate,
  };
}

function useCdcAvailabilityStatus(
  name: string,
  enabled: boolean,
  checkAvailability: (name: string) => Promise<boolean>
): TCdcAvailabilityStatus {
  const normalizedName = name.trim();
  const [result, setResult] = useState<{
    name: string;
    status: TCdcAvailabilityStatus;
  }>({ name: "", status: "idle" });

  useEffect(() => {
    let cancelled = false;
    const delay = enabled && normalizedName ? 500 : 0;
    const timeout = window.setTimeout(() => {
      if (!enabled || !normalizedName) {
        setResult({ name: "", status: "idle" });
        return;
      }

      setResult({ name: normalizedName, status: "checking" });
      void checkAvailability(normalizedName)
        .then((available) => {
          if (!cancelled) {
            setResult({
              name: normalizedName,
              status: available ? "available" : "unavailable",
            });
          }
        })
        .catch(() => {
          if (!cancelled) setResult({ name: normalizedName, status: "error" });
        });
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [checkAvailability, enabled, normalizedName]);

  if (!enabled || !normalizedName) return "idle";
  return result.name === normalizedName ? result.status : "checking";
}

function getSourceDatabaseTypeFromClass(connectorClass?: string): SourceDatabaseType {
  if (connectorClass?.includes("mysql")) return "MYSQL";
  if (connectorClass?.includes("mariadb")) return "MARIADB";
  if (connectorClass?.includes("sqlserver")) return "SQLSERVER";
  if (connectorClass?.includes("oracle")) return "ORACLEDB";
  return "POSTGRESQL";
}

export function useDatabaseAwareDestinationConnectorModal({
  open,
  onOpenChange,
  editConnectorName,
  editSourceName,
}: DatabaseAwareDestinationModalProps) {
  const [databaseType, setDatabaseType] = useState<DestinationDatabaseType | "">("POSTGRESQL");
  const [step, setStep] = useState(1);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<TDatabaseConnectionStatus>("idle");
  const [kafkaConnectionStatus, setKafkaConnectionStatus] =
    useState<TDatabaseConnectionStatus>("idle");
  const [config, setConfig] = useState<Record<string, string>>(POSTGRES_DESTINATION_DEFAULTS);
  const [initialConfig, setInitialConfig] = useState<Record<string, string>>(
    POSTGRES_DESTINATION_DEFAULTS
  );
  const sinkConnectorMutation = useCdcSinkConnectorMutation();
  const kafkaConnectorMutation = useCdcKafkaConnectorMutation();
  const connectionTestMutation = useCdcConnectionTestMutation();
  const kafkaConnectionTestMutation = useCdcKafkaConnectionTestMutation();
  const updateSinkConnectorMutation = useUpdateCdcSinkConnectorMutation();
  const updateKafkaConnectorMutation = useUpdateCdcKafkaConnectorMutation();
  const sslUploadMutation = useCdcSslUploadMutation();
  const [isUploadingSslFile, setIsUploadingSslFile] = useState(false);
  const { data: editConfigData } = useCdcConnectorConfig(
    { name: editConnectorName ?? "", connectUrl: "" },
    open && Boolean(editConnectorName)
  );
  const [loadedEditConfig, setLoadedEditConfig] = useState<{
    data: typeof editConfigData;
    sourceName: string | undefined;
  } | null>(null);
  const isNewEditConfig =
    open &&
    editConfigData &&
    (loadedEditConfig?.data !== editConfigData || loadedEditConfig.sourceName !== editSourceName);

  if (isNewEditConfig) {
    const parsed = parseJdbcUrl(editConfigData.config["connection.url"]);
    const nextConfig: Record<string, string> = {
      ...editConfigData.config,
      ...parsed,
      name: editConfigData.name,
      "source.connector.name":
        editConfigData.config["source.connector.name"] ?? editSourceName ?? "",
    };
    const isKafka = nextConfig["connector.class"]?.includes("MirrorSource") ?? false;
    const isClickHouse =
      nextConfig["connector.class"] === "com.clickhouse.kafka.connect.ClickHouseSinkConnector";
    const normalizedKafkaConfig = isKafka
      ? prepareKafkaConfigurationForEdit(nextConfig)
      : nextConfig;
    const editFormConfig = {
      ...(isKafka ? stripRemovedKafkaConfiguration(normalizedKafkaConfig) : normalizedKafkaConfig),
      ...(isClickHouse
        ? { "clickhouse.target.table": getClickHouseTargetTable(nextConfig.topic2TableMap) }
        : {}),
      "destination.type": isKafka ? "kafka" : "database",
    };

    setLoadedEditConfig({ data: editConfigData, sourceName: editSourceName });
    setConfig(editFormConfig);
    setInitialConfig(editFormConfig);
    setDatabaseType(
      getDestinationDatabaseType(nextConfig["connection.url"], nextConfig["connector.class"])
    );
    setConnectionStatus("idle");
    setKafkaConnectionStatus("idle");
    setStep(1);
  } else if (!open && loadedEditConfig) {
    setLoadedEditConfig(null);
    setInitialConfig(POSTGRES_DESTINATION_DEFAULTS);
  }

  const profile = databaseType ? DESTINATION_DATABASE_PROFILES[databaseType] : undefined;
  const isKafkaDestination = config["destination.type"] === "kafka";
  const steps = isKafkaDestination
    ? DATABASE_AWARE_KAFKA_STEPS
    : (profile?.steps ?? DATABASE_AWARE_DESTINATION_STEPS);
  const activeStep = steps[step - 1];
  const { data: cdcConnectorsData } = useCdcConnectors();
  const sourceOptions = useMemo(() => {
    const seen = new Set<string>();

    return (cdcConnectorsData?.data.content ?? []).flatMap((connector) => {
      const name = connector.sourceConnectorName.trim();
      if (!name || name === "-" || seen.has(name)) return [];
      seen.add(name);
      return [{ value: name, label: name }];
    });
  }, [cdcConnectorsData?.data.content]);
  const shouldLoadSourceDetails =
    (isKafkaDestination || step === 4) && Boolean(config["source.connector.name"]?.trim());
  const { data: sourceDetailsData, isLoading: isLoadingSourceDetails } = useCdcConnectorDetails(
    { connector: config["source.connector.name"] ?? "", connectUrl: "" },
    shouldLoadSourceDetails
  );
  const sourceNode = useMemo(() => {
    const nodes = sourceDetailsData?.data?.nodes ?? [];
    const sourceName = config["source.connector.name"];
    return (
      nodes.find((node) => node.id === sourceName) ?? nodes.find((node) => node.type === "SOURCE")
    );
  }, [config, sourceDetailsData?.data?.nodes]);
  const sourceTopics = sourceNode?.topics ?? [];
  const sourceTables = sourceNode?.tableIncludeList ?? [];
  const primarySourceTopic = sourceTopics[0] ?? "";

  useEffect(() => {
    if (!open || !isKafkaDestination || editConnectorName || !primarySourceTopic) return;

    const syncTopicTimeout = window.setTimeout(() => {
      setConfig((current) =>
        current.topics === primarySourceTopic ? current : { ...current, topics: primarySourceTopic }
      );
    }, 0);

    return () => window.clearTimeout(syncTopicTimeout);
  }, [editConnectorName, isKafkaDestination, open, primarySourceTopic]);

  const existingKafkaConfig =
    editConnectorName && editConfigData ? editConfigData.config : undefined;
  const stepCompletion = steps.map((item) => {
    const isComplete = isDestinationStepComplete(
      item.key,
      isKafkaDestination,
      databaseType,
      config,
      existingKafkaConfig
    );

    if (item.key === "connection") {
      const connectionTestSucceeded = isKafkaDestination
        ? kafkaConnectionStatus === "connected"
        : connectionStatus === "connected";

      return isComplete && connectionTestSucceeded;
    }

    return isComplete;
  });
  const isFormComplete = stepCompletion.every(Boolean);
  const databaseOptions = useMemo(
    () =>
      Object.entries(DESTINATION_DATABASE_PROFILES).map(([value, item]) => ({
        value: value as DestinationDatabaseType,
        label: item.label,
        icon: item.icon,
        iconColor: item.iconColor,
      })),
    []
  );

  const updateConfig = (key: string, value: string) => {
    if (isKafkaDestination && kafkaConnectionStatus !== "idle") {
      setKafkaConnectionStatus("idle");
    }
    if (
      key.startsWith("database.") ||
      key.startsWith("connection.") ||
      [
        "hostname",
        "port",
        "database",
        "username",
        "password",
        "ssl",
        "sslMode",
        "sslRootCert",
        "sslCert",
        "sslKey",
      ].includes(key)
    ) {
      setConnectionStatus("idle");
    }
    setConfig((current) => {
      const nextConfig = {
        ...current,
        [key]: value,
        ...(key === "source.connector.name" ? { topics: "" } : {}),
      };

      return key === "target.cluster.security.protocol" || key === "ui.use_mtls"
        ? normalizeKafkaSecurityConfiguration(nextConfig, true)
        : nextConfig;
    });
  };

  const runKafkaConnectionTest = async () => {
    setKafkaConnectionStatus("testing");

    try {
      await kafkaConnectionTestMutation.mutateAsync();
      setKafkaConnectionStatus("connected");
      toast.success("Kafka connection test succeeded");
    } catch (error) {
      setKafkaConnectionStatus("failed");
      toast.error(error instanceof Error ? error.message : "Kafka connection test failed");
    }
  };

  const runConnectionTest = async () => {
    const isClickHouse = databaseType === "CLICKHOUSE";
    const isPostgres = databaseType === "POSTGRESQL";
    const port = Number(isClickHouse ? config.port : config["database.port"]);

    if (!Number.isFinite(port)) {
      setConnectionStatus("failed");
      toast.error("Database port must be a valid number");
      return;
    }

    setConnectionStatus("testing");
    try {
      await connectionTestMutation.mutateAsync({
        type: databaseType,
        host: isClickHouse ? (config.hostname ?? "") : (config["database.host"] ?? ""),
        port,
        databaseName: isClickHouse ? (config.database ?? "") : (config["database.name"] ?? ""),
        username: isClickHouse ? (config.username ?? "") : (config["connection.username"] ?? ""),
        password: isClickHouse ? (config.password ?? "") : (config["connection.password"] ?? ""),
        ...(isClickHouse || isPostgres
          ? {
              ssl: config.ssl === "true",
              ...(config.ssl === "true"
                ? {
                    sslMode: config.sslMode ?? (isClickHouse ? "STRICT" : "prefer"),
                    ...(config.sslRootCert ? { sslRootCert: config.sslRootCert } : {}),
                    ...(config.sslCert ? { sslCert: config.sslCert } : {}),
                    ...(config.sslKey ? { sslKey: config.sslKey } : {}),
                  }
                : {}),
            }
          : {}),
      });
      setConnectionStatus("connected");
      toast.success("Database connection test succeeded");
    } catch (error) {
      setConnectionStatus("failed");
      toast.error(error instanceof Error ? error.message : "Database connection test failed");
    }
  };

  const uploadSslFile = async (
    file: File,
    field: TCdcSslField,
    target: TCdcSslUploadTarget = "CLICKHOUSE",
    configField: string = field
  ) => {
    setIsUploadingSslFile(true);

    try {
      const path = await sslUploadMutation.mutateAsync({ file, target });
      setConfig((current) => ({
        ...current,
        [configField]: path,
      }));
      if (target === "KAFKA_TARGET") setKafkaConnectionStatus("idle");
      else setConnectionStatus("idle");
      toast.success("SSL file uploaded successfully");
      return path;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload SSL file");
      return undefined;
    } finally {
      setIsUploadingSslFile(false);
    }
  };

  const selectDatabase = (value: string) => {
    const type = value as DestinationDatabaseType;
    const defaults = getDestinationDefaults(type);

    setDatabaseType(type);
    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setConfig((current) => ({
      ...defaults,
      "destination.type": current["destination.type"] ?? "database",
      "source.connector.name": current["source.connector.name"] ?? "",
    }));
  };

  const selectDestinationType = (value: string) => {
    const destinationType = value === "kafka" ? "kafka" : "database";
    const sourceName = config["source.connector.name"] ?? "";
    const selectedDatabaseType = databaseType || "POSTGRESQL";

    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setKafkaConnectionStatus("idle");
    if (destinationType === "database") setDatabaseType(selectedDatabaseType);
    setConfig(
      destinationType === "kafka"
        ? { ...KAFKA_DESTINATION_DEFAULTS, "source.connector.name": sourceName }
        : { ...getDestinationDefaults(selectedDatabaseType), "source.connector.name": sourceName }
    );
  };

  const reset = () => {
    setDatabaseType("POSTGRESQL");
    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setConnectionStatus("idle");
    setKafkaConnectionStatus("idle");
    setConfig(POSTGRES_DESTINATION_DEFAULTS);
    setInitialConfig(POSTGRES_DESTINATION_DEFAULTS);
  };

  const handleCreate = async () => {
    if (!isFormComplete) {
      toast.error("Complete all required fields before creating the destination connector");
      return;
    }

    if (isKafkaDestination) {
      const { name, "connect.url": connectUrl, ...kafkaConfig } = config;
      const kafkaConfigWithPreservedSecrets = editConnectorName
        ? preserveBlankKafkaSecrets(kafkaConfig, editConfigData?.config)
        : kafkaConfig;
      const sanitizedKafkaConfig = stripRemovedKafkaConfiguration(kafkaConfigWithPreservedSecrets);
      const kafkaConfigWithMetadata = {
        ...sanitizedKafkaConfig,
        "source.db.type": sourceNode?.dbType ?? "",
        "source.table.collection": sourceTables[0] ?? "",
      };
      const kafkaPayload = {
        name: name ?? "",
        config: {
          ...kafkaConfigWithMetadata,
        },
      };

      try {
        if (editConnectorName) {
          await updateKafkaConnectorMutation.mutateAsync({
            name: editConnectorName,
            config: kafkaPayload.config,
            connectUrl,
          });
        } else {
          await kafkaConnectorMutation.mutateAsync({ ...kafkaPayload, connectUrl });
        }
        toast.success(
          editConnectorName
            ? "Kafka destination connector updated successfully"
            : "Kafka destination connector created successfully"
        );
        reset();
        onOpenChange(false);
      } catch (error) {
        const { title, issues } = getCdcCreationErrorDetails(
          error,
          "Failed to create Kafka destination connector",
          KAFKA_DESTINATION_CONFIG_STEPS
        );
        toast.error(title, { description: issues.join("\n") });
      }
      return;
    }

    if (databaseType === "CLICKHOUSE") {
      const { "clickhouse.target.table": targetTable, ...clickHouseConfig } = config;
      if (clickHouseConfig.ssl !== "true") {
        delete clickHouseConfig.sslRootCert;
        delete clickHouseConfig.sslCert;
        delete clickHouseConfig.sslKey;
        delete clickHouseConfig.sslMode;
      } else {
        clickHouseConfig.sslMode = clickHouseConfig.sslMode ?? "STRICT";
        for (const key of ["sslRootCert", "sslCert", "sslKey"]) {
          if (!clickHouseConfig[key]?.trim()) delete clickHouseConfig[key];
        }
      }
      const clickHousePayload = {
        name: config.name ?? "",
        config: {
          ...clickHouseConfig,
          "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
          "tasks.max": config["tasks.max"] ?? "1",
          topics: config.topics ?? "",
          topic2TableMap: `${config.topics ?? ""}=${targetTable ?? ""}`,
          hostname: config.hostname ?? "",
          port: config.port ?? "8123",
          database: config.database ?? "",
          username: config.username ?? "",
          password: config.password ?? "",
          client_version: config.client_version ?? "V1",
        },
      };

      try {
        if (editConnectorName) {
          await updateSinkConnectorMutation.mutateAsync({
            name: editConnectorName,
            config: clickHousePayload.config,
          });
        } else {
          await sinkConnectorMutation.mutateAsync(clickHousePayload);
        }
        toast.success(
          editConnectorName
            ? "ClickHouse destination connector updated successfully"
            : "ClickHouse destination connector created successfully"
        );
        reset();
        onOpenChange(false);
      } catch (error) {
        const { title, issues } = getCdcCreationErrorDetails(
          error,
          "Failed to create ClickHouse destination connector",
          DATABASE_DESTINATION_CONFIG_STEPS
        );
        toast.error(title, { description: issues.join("\n") });
      }
      return;
    }

    const jdbcUrl = buildJdbcUrl(databaseType, config);
    const sinkPayload = {
      name: config.name ?? "",
      config: {
        "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
        "tasks.max": config["tasks.max"] ?? "1",
        topics: config.topics ?? "",
        "connection.url": jdbcUrl,
        "connection.username": config["connection.username"] ?? "",
        "connection.password": config["connection.password"] ?? "",
        "table.name.format": buildTargetTableName(databaseType, config),
        "primary.key.fields": config["primary.key.fields"] ?? "",
        "primary.key.mode": config["primary.key.mode"] ?? "record_key",
        "insert.mode": config["insert.mode"] ?? "upsert",
        "schema.evolution": config["schema.evolution"] ?? "basic",
        "delete.enabled": config["delete.enabled"] ?? "true",
        "batch.size": config["batch.size"] ?? "3000",
        "quote.identifiers": config["quote.identifiers"] ?? "false",
        "delete.tombstone.handling.mode": config["delete.tombstone.handling.mode"] ?? "",
      },
    };

    try {
      if (editConnectorName) {
        await updateSinkConnectorMutation.mutateAsync({
          name: editConnectorName,
          config: sinkPayload.config,
        });
      } else {
        await sinkConnectorMutation.mutateAsync(sinkPayload);
      }
      toast.success(
        editConnectorName
          ? "Destination connector updated successfully"
          : "Destination connector created successfully"
      );
      reset();
      onOpenChange(false);
    } catch (error) {
      const { title, issues } = getCdcCreationErrorDetails(
        error,
        "Failed to create destination connector",
        DATABASE_DESTINATION_CONFIG_STEPS
      );
      toast.error(title, { description: issues.join("\n") });
    }
  };

  return {
    databaseType,
    step,
    setStep,
    showPreview,
    setShowPreview,
    confirmationOpen,
    setConfirmationOpen,
    connectionStatus,
    kafkaConnectionStatus,
    config,
    initialConfig,
    profile,
    isKafkaDestination,
    steps,
    activeStep,
    stepCompletion,
    isFormComplete,
    sourceOptions,
    sourceNode,
    sourceTopics,
    sourceTables,
    isLoadingSourceDetails,
    databaseOptions,
    sinkConnectorMutation,
    kafkaConnectorMutation,
    updateSinkConnectorMutation,
    updateKafkaConnectorMutation,
    uploadSslFile,
    isUploadingSslFile,
    updateConfig,
    runConnectionTest,
    runKafkaConnectionTest,
    selectDatabase,
    selectDestinationType,
    reset,
    handleCreate,
    isKafkaConnectionComplete: isKafkaConnectionFormComplete(config, existingKafkaConfig),
  };
}

function getDestinationDefaults(type: DestinationDatabaseType): Record<string, string> {
  if (type === "POSTGRESQL") return POSTGRES_DESTINATION_DEFAULTS;
  if (type === "MARIADB") return MARIADB_DESTINATION_DEFAULTS;
  if (type === "MYSQL") return MYSQL_DESTINATION_DEFAULTS;
  if (type === "SQLSERVER") return SQLSERVER_DESTINATION_DEFAULTS;
  if (type === "ORACLEDB") return ORACLE_DESTINATION_DEFAULTS;
  if (type === "CLICKHOUSE") return CLICKHOUSE_DESTINATION_DEFAULTS;
  return { "destination.type": "database" };
}

function isKafkaConnectionFormComplete(
  config: Record<string, string>,
  existingConfig?: Record<string, string>
) {
  const securityProtocol = config["target.cluster.security.protocol"];
  const requiredFields = [
    config.name,
    config["target.cluster.bootstrap.servers"],
    config["tasks.max"],
    securityProtocol,
  ];

  if (
    !requiredFields.every((value) => value?.trim()) ||
    !isKafkaBootstrapServersValid(config["target.cluster.bootstrap.servers"])
  ) {
    return false;
  }

  if (isKafkaSaslProtocol(securityProtocol)) {
    const hasSaslPassword =
      Boolean(config["target.cluster.sasl.password"]?.trim()) ||
      isKafkaSaslProtocol(existingConfig?.["target.cluster.security.protocol"]);

    if (
      !hasConfiguredValues(config, [
        "target.cluster.sasl.mechanism",
        "target.cluster.sasl.username",
      ]) ||
      !hasSaslPassword
    ) {
      return false;
    }
  }

  if (isKafkaSslProtocol(securityProtocol) && config["ui.use_mtls"] === "true") {
    const hadExistingMtls = hasKafkaMtlsConfiguration(existingConfig);
    const hasKeystorePassword =
      Boolean(config["target.cluster.ssl.keystore.password"]?.trim()) || hadExistingMtls;
    const hasKeyPassword =
      Boolean(config["target.cluster.ssl.key.password"]?.trim()) || hadExistingMtls;

    return (
      Boolean(config["target.cluster.ssl.keystore.location"]?.trim()) &&
      hasKeystorePassword &&
      hasKeyPassword
    );
  }

  return true;
}

function hasConfiguredValues(config: Record<string, string>, keys: string[]) {
  return keys.every((key) => Boolean(config[key]?.trim()));
}

function isKafkaBootstrapServersValid(value?: string) {
  if (!value?.trim()) return false;

  return value.split(",").every((broker) => {
    const match = broker.trim().match(/^(\[[^\]]+\]|[^,\s:]+):(\d+)$/);
    if (!match) return false;

    const port = Number(match[2]);
    return port >= 1 && port <= 65_535;
  });
}

function isSourceStepComplete(
  stepKey: SourceStepKey,
  databaseType: SourceDatabaseType | "",
  config: Record<string, string>,
  allowBlankPassword = false
) {
  if (stepKey === "identity") {
    return Boolean(databaseType) && hasConfiguredValues(config, ["name", "tasks.max"]);
  }

  if (stepKey === "connection") {
    if (!databaseType) return false;
    const databaseKey =
      databaseType === "MYSQL" || databaseType === "MARIADB"
        ? "database.include.list"
        : databaseType === "SQLSERVER"
          ? "database.names"
          : "database.dbname";
    const keys = ["database.hostname", "database.port", "database.user", databaseKey];
    const hasPassword = allowBlankPassword || Boolean(config["database.password"]?.trim());
    const connectionComplete =
      databaseType === "ORACLEDB"
        ? hasConfiguredValues(config, [...keys, "database.pdb.name"])
        : hasConfiguredValues(config, keys);
    return connectionComplete && hasPassword;
  }

  if (stepKey === "scope") {
    const keys =
      databaseType === "MYSQL" || databaseType === "MARIADB"
        ? ["table.include.list"]
        : ["schema.include.list", "table.include.list"];
    return hasConfiguredValues(config, keys);
  }

  if (stepKey === "capture") {
    return databaseType === "POSTGRESQL"
      ? hasConfiguredValues(config, ["snapshot.mode", "publication.name", "slot.name"])
      : hasConfiguredValues(config, ["snapshot.mode"]);
  }

  return false;
}

function isDestinationStepComplete(
  stepKey: DestinationStepKey,
  isKafkaDestination: boolean,
  databaseType: DestinationDatabaseType | "",
  config: Record<string, string>,
  existingKafkaConfig?: Record<string, string>
) {
  if (isKafkaDestination) {
    if (stepKey === "identity") {
      return hasConfiguredValues(config, ["source.connector.name", "destination.type", "topics"]);
    }
    if (stepKey === "connection") {
      return isKafkaConnectionFormComplete(config, existingKafkaConfig);
    }
    if (stepKey === "write") {
      return hasConfiguredValues(config, ["key.converter", "value.converter"]);
    }
    return false;
  }

  if (stepKey === "identity") {
    return (
      Boolean(databaseType) &&
      hasConfiguredValues(config, ["source.connector.name", "destination.type", "name"])
    );
  }
  if (stepKey === "connection") {
    const keys =
      databaseType === "CLICKHOUSE"
        ? ["hostname", "port", "database", "username", "password"]
        : [
            "database.host",
            "database.port",
            "database.name",
            "connection.username",
            "connection.password",
          ];
    return hasConfiguredValues(config, keys);
  }
  if (stepKey === "write") {
    if (databaseType === "CLICKHOUSE") {
      return hasConfiguredValues(config, ["clickhouse.target.table"]);
    }

    return hasConfiguredValues(config, ["table.name.format", "insert.mode"]);
  }
  return hasConfiguredValues(config, ["source.connector.name", "topics"]);
}

function buildJdbcUrl(databaseType: DestinationDatabaseType | "", config: Record<string, string>) {
  const host = config["database.host"] ?? "";
  const port = config["database.port"] ?? "";
  const database = config["database.name"] ?? "";
  const jdbcOptions = config["jdbc.options"]?.trim();
  if (databaseType === "SQLSERVER") {
    const encrypt = config["database.encrypt"] ?? "false";
    const trustServerCertificate = config["database.trust.server.certificate"] ?? "true";
    return `jdbc:sqlserver://${host}:${port};databaseName=${database};encrypt=${encrypt};trustServerCertificate=${trustServerCertificate}`;
  }
  if (databaseType === "ORACLEDB") return `jdbc:oracle:thin:@//${host}:${port}/${database}`;
  const protocol =
    databaseType === "POSTGRESQL" ? "postgresql" : databaseType === "MARIADB" ? "mariadb" : "mysql";
  const postgresSslOptions =
    databaseType === "POSTGRESQL" && config.ssl === "true"
      ? [
          `sslmode=${config.sslMode ?? "prefer"}`,
          config.sslRootCert ? `sslrootcert=${config.sslRootCert}` : "",
          config.sslCert ? `sslcert=${config.sslCert}` : "",
          config.sslKey ? `sslkey=${config.sslKey}` : "",
        ]
          .filter(Boolean)
          .join("&")
      : "";
  const options = [jdbcOptions?.replace(/^\?/, ""), postgresSslOptions].filter(Boolean).join("&");
  const query = options ? `?${options}` : "";
  return `jdbc:${protocol}://${host}:${port}/${database}${query}`;
}

function parseJdbcUrl(connectionUrl?: string): Record<string, string> {
  if (!connectionUrl) return {};
  const match = connectionUrl.match(
    /^jdbc:[^:]+:\/\/([^:/;]+):(\d+)[/;](?:databaseName=)?([^?;]+)/i
  );
  if (!match) return {};

  const parsedConfig: Record<string, string> = {
    "database.host": match[1],
    "database.port": match[2],
    "database.name": match[3],
  };
  const query = connectionUrl.split("?")[1];
  if (!query) return parsedConfig;

  const params = new URLSearchParams(query);
  const sslMode = params.get("sslmode")?.toLowerCase();
  if (sslMode) {
    parsedConfig.ssl = sslMode !== "disable" ? "true" : "false";
    parsedConfig.sslMode = sslMode;
  }
  const sslPathConfig: Record<string, string> = {
    sslrootcert: "sslRootCert",
    sslcert: "sslCert",
    sslkey: "sslKey",
  };
  for (const [queryKey, configKey] of Object.entries(sslPathConfig)) {
    const value = params.get(queryKey);
    if (value) parsedConfig[configKey] = value;
  }

  return parsedConfig;
}

const REMOVED_KAFKA_CONFIG_KEYS = new Set([
  "destination.target.name",
  "target.cluster.alias",
  "value.converter.schemas.enable",
  "replication.policy.class",
  "emit.heartbeats.enabled",
  "refresh.topics.enabled",
  "refresh.topics.interval.seconds",
  "sync.topic.configs.enabled",
  "sync.topic.acls.enabled",
  "errors.log.enable",
  "errors.tolerance",
  "raw.advanced.config",
  "ui.target_sasl_username",
  "ui.target_sasl_password",
  "ssl.use.client.certificate",
  "ssl.keystore.location",
  "ssl.keystore.password",
  "ssl.key.password",
  "ssl.endpoint.identification.algorithm",
  "security.mode",
  "sasl.mechanism",
  "sasl.username",
  "sasl.password",
  "sasl.jaas.config",
  "ssl.truststore.location",
  "ssl.truststore.password",
  "ssl.truststore.type",
]);

function stripRemovedKafkaConfiguration(config: Record<string, string>): Record<string, string> {
  return normalizeKafkaSecurityConfiguration(
    Object.fromEntries(
      Object.entries(config).filter(([key]) => !REMOVED_KAFKA_CONFIG_KEYS.has(key))
    )
  );
}

const KAFKA_SECRET_CONFIG_KEYS = [
  "target.cluster.sasl.password",
  "target.cluster.ssl.truststore.password",
  "target.cluster.ssl.keystore.password",
  "target.cluster.ssl.key.password",
] as const;

function isKafkaSaslProtocol(protocol?: string) {
  return protocol === "SASL_PLAINTEXT" || protocol === "SASL_SSL";
}

function isKafkaSslProtocol(protocol?: string) {
  return protocol === "SSL" || protocol === "SASL_SSL";
}

function hasKafkaMtlsConfiguration(config?: Record<string, string>) {
  return (
    config?.["ui.use_mtls"] === "true" ||
    config?.["ssl.use.client.certificate"] === "true" ||
    Boolean(
      config?.["target.cluster.ssl.keystore.location"]?.trim() ||
      config?.["ssl.keystore.location"]?.trim()
    )
  );
}

function normalizeKafkaSecurityConfiguration(
  config: Record<string, string>,
  applyDefaults = false
) {
  const normalizedConfig = { ...config };
  const securityProtocol = normalizedConfig["target.cluster.security.protocol"] ?? "PLAINTEXT";
  const usesSasl = isKafkaSaslProtocol(securityProtocol);
  const usesSsl = isKafkaSslProtocol(securityProtocol);

  normalizedConfig["target.cluster.security.protocol"] = securityProtocol;

  if (usesSasl) {
    if (applyDefaults && !normalizedConfig["target.cluster.sasl.mechanism"]) {
      normalizedConfig["target.cluster.sasl.mechanism"] = "PLAIN";
    }
  } else {
    delete normalizedConfig["target.cluster.sasl.mechanism"];
    delete normalizedConfig["target.cluster.sasl.jaas.config"];
    delete normalizedConfig["target.cluster.sasl.username"];
    delete normalizedConfig["target.cluster.sasl.password"];
    delete normalizedConfig["ui.target_sasl_username"];
    delete normalizedConfig["ui.target_sasl_password"];
  }

  if (usesSsl) {
    if (applyDefaults) {
      normalizedConfig["target.cluster.ssl.truststore.type"] ??= "JKS";
      normalizedConfig["ui.use_mtls"] ??= "true";
      normalizedConfig["target.cluster.ssl.endpoint.identification.algorithm"] ??= "https";
      if (normalizedConfig["ui.use_mtls"] === "true") {
        normalizedConfig["target.cluster.ssl.keystore.type"] ??= "JKS";
      }
    }
  } else {
    delete normalizedConfig["target.cluster.ssl.truststore.location"];
    delete normalizedConfig["target.cluster.ssl.truststore.password"];
    delete normalizedConfig["target.cluster.ssl.truststore.type"];
    delete normalizedConfig["ui.use_mtls"];
    delete normalizedConfig["target.cluster.ssl.endpoint.identification.algorithm"];
  }

  if (!usesSsl || normalizedConfig["ui.use_mtls"] !== "true") {
    delete normalizedConfig["target.cluster.ssl.keystore.location"];
    delete normalizedConfig["target.cluster.ssl.keystore.type"];
    delete normalizedConfig["target.cluster.ssl.keystore.password"];
    delete normalizedConfig["target.cluster.ssl.key.password"];
  }

  return normalizedConfig;
}

function prepareKafkaConfigurationForEdit(config: Record<string, string>) {
  const normalizedConfig: Record<string, string> = {
    ...KAFKA_DESTINATION_DEFAULTS,
    ...config,
  };
  const saslUsername = config["target.cluster.sasl.username"] ?? config["ui.target_sasl_username"];

  if (saslUsername) normalizedConfig["target.cluster.sasl.username"] = saslUsername;
  if (!normalizedConfig["ui.use_mtls"] && hasKafkaMtlsConfiguration(config)) {
    normalizedConfig["ui.use_mtls"] = "true";
  }

  const displayConfig = normalizeKafkaSecurityConfiguration(normalizedConfig, true);
  for (const key of KAFKA_SECRET_CONFIG_KEYS) {
    displayConfig[key] = "";
  }

  return displayConfig;
}

function preserveBlankKafkaSecrets(
  config: Record<string, string>,
  existingConfig?: Record<string, string>
) {
  const configWithSecrets = { ...config };

  for (const key of KAFKA_SECRET_CONFIG_KEYS) {
    if (configWithSecrets[key]?.trim()) continue;

    const existingSecret =
      existingConfig?.[key] ??
      (key === "target.cluster.sasl.password"
        ? existingConfig?.["ui.target_sasl_password"]
        : undefined);
    if (existingSecret?.trim()) configWithSecrets[key] = existingSecret;
    else delete configWithSecrets[key];
  }

  return configWithSecrets;
}

function getDestinationDatabaseType(
  connectionUrl?: string,
  connectorClass?: string
): DestinationDatabaseType {
  if (connectorClass === "com.clickhouse.kafka.connect.ClickHouseSinkConnector")
    return "CLICKHOUSE";
  if (connectionUrl?.startsWith("jdbc:mariadb")) return "MARIADB";
  if (connectionUrl?.startsWith("jdbc:mysql")) return "MYSQL";
  if (connectionUrl?.startsWith("jdbc:sqlserver")) return "SQLSERVER";
  if (connectionUrl?.startsWith("jdbc:oracle")) return "ORACLEDB";
  return "POSTGRESQL";
}

function getClickHouseTargetTable(topicToTableMap?: string) {
  return topicToTableMap?.split("=").slice(1).join("=") ?? "";
}

function buildTargetTableName(
  databaseType: DestinationDatabaseType | "",
  config: Record<string, string>
) {
  const targetTable = config["table.name.format"] ?? "";
  const schema = config["database.schema"]?.trim();
  return (databaseType === "POSTGRESQL" ||
    databaseType === "SQLSERVER" ||
    databaseType === "ORACLEDB") &&
    schema &&
    targetTable
    ? `${schema}.${targetTable}`
    : targetTable;
}
