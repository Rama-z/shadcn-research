import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  CLICKHOUSE_DESTINATION_DEFAULTS,
  DATABASE_AWARE_DESTINATION_STEPS,
  DATABASE_AWARE_KAFKA_STEPS,
  DESTINATION_DATABASE_PROFILES,
  KAFKA_DESTINATION_DEFAULTS,
  MARIADB_DESTINATION_DEFAULTS,
  MYSQL_DESTINATION_DEFAULTS,
  ORACLE_DESTINATION_DEFAULTS,
  POSTGRES_DESTINATION_DEFAULTS,
  SOURCE_DATABASE_DEFAULTS,
  SOURCE_DATABASE_PROFILES,
  SQLSERVER_DESTINATION_DEFAULTS,
} from "./cdc-form.constants";
import {
  DATABASE_DESTINATION_CONFIG_STEPS,
  getCdcCreationErrorDetails,
  KAFKA_DESTINATION_CONFIG_STEPS,
  SOURCE_CONFIG_STEPS,
} from "./cdc-form-error";
import type { ConnectorLineageQuery } from "../application/cdc-read.gateway";
import type { DatabaseConnectionTestInput } from "../application/cdc-connection-test.commands";
import { CdcSslUploadFailure } from "../application/cdc-ssl-upload.command";
import { CdcKafkaFailure } from "../application/cdc-kafka.commands";
import { getCdcSourceConnectorClass } from "../domain/cdc-source";
import { CDC_KAFKA_SECRET_KEYS, getCdcKafkaSecretIntents } from "../domain/cdc-kafka";
import {
  hasKafkaMtlsConfiguration,
  isKafkaSaslProtocol,
  isKafkaSslProtocol,
  normalizeKafkaSecurityConfiguration,
} from "../domain/cdc-kafka-security";
import { cdcReadQueries } from "./cdc-read.queries";
import {
  useConfiguredKafkaServiceTest,
  useDatabaseConnectionTest,
} from "./cdc-connection-test.hooks";
import {
  useCdcDatabaseDestinationSaveMutation,
  useCdcDestinationDraft,
} from "./cdc-destination.hooks";
import { useCdcDestinationSourceContext } from "./cdc-destination-source.hooks";
import { useCdcKafkaSaveMutation } from "./cdc-kafka.hooks";
import { useCdcSslUploadMutation } from "./cdc-ssl-upload.hooks";
import {
  useCdcSourceAvailabilityStatus,
  useCdcSourceDraft,
  useCdcSourceSaveMutation,
} from "./cdc-source.hooks";
import type { ConnectionFingerprintInput } from "../domain/cdc-connection-fingerprint";
import { isKafkaBootstrapServersValid } from "./cdc-kafka-validation";
import type {
  DatabaseAwareDestinationModalProps,
  DatabaseAwareSourceModalProps,
  DestinationDatabaseType,
  DestinationStepKey,
  SourceDatabaseType,
  SourceStepKey,
  TCdcSslField,
  TCdcSslUploadTarget,
} from "./cdc-form.types";

export function useCdcConnectors() {
  return useQuery(cdcReadQueries.relationships());
}

export function useCdcConnectorDetails(params: ConnectorLineageQuery, enabled = true) {
  return useQuery({
    ...cdcReadQueries.lineage(params),
    enabled: enabled && Boolean(params.connector.trim()),
  });
}

export { useCdcSslUploadMutation } from "./cdc-ssl-upload.hooks";

function getSourceDatabaseConnectionTestInput(
  databaseType: SourceDatabaseType | "",
  config: Record<string, string>,
  password: string
): DatabaseConnectionTestInput {
  const sslMode = databaseType === "POSTGRESQL" ? config["database.sslmode"] : undefined;

  return {
    databaseType,
    host: config["database.hostname"] ?? "",
    port: config["database.port"] ?? "",
    databaseName:
      databaseType === "MYSQL" || databaseType === "MARIADB"
        ? (config["database.include.list"] ?? "")
        : databaseType === "SQLSERVER"
          ? (config["database.names"] ?? "")
          : (config["database.dbname"] ?? ""),
    username: config["database.user"] ?? "",
    password,
    ...(databaseType === "POSTGRESQL"
      ? {
          ssl: Boolean(sslMode && sslMode !== "disable"),
          sslMode,
          sslRootCert: config["database.sslrootcert"],
          sslCert: config["database.sslcert"],
          sslKey: config["database.sslkey"],
        }
      : {}),
  };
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
  const [showPreview, setShowPreview] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const sslUploadMutation = useCdcSslUploadMutation();
  const sourceSaveMutation = useCdcSourceSaveMutation();
  const sourceConnectorMutation = sourceSaveMutation;
  const updateSourceConnectorMutation = sourceSaveMutation;
  const [isUploadingSslFile, setIsUploadingSslFile] = useState(false);
  const { data: editConfigData } = useCdcSourceDraft(
    editConnectorName ?? "",
    open && Boolean(editConnectorName)
  );
  // Keep this separate from the query's cached data so a cached response on the
  // first render still hydrates the edit form.
  const [loadedEditConfig, setLoadedEditConfig] = useState<typeof editConfigData>();

  if (open && editConfigData && editConfigData !== loadedEditConfig) {
    const editSourceConfig: Record<string, string> = {
      ...editConfigData.settings,
      name: editConfigData.name,
    };

    setLoadedEditConfig(editConfigData);
    setDatabaseType(editConfigData.databaseType);
    setExistingDatabasePassword(editConfigData.retainedPassword ?? "");
    setConfig(editSourceConfig);
    setInitialConfig(editSourceConfig);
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
  const publicationAvailabilityStatus = useCdcSourceAvailabilityStatus(
    "publication",
    config["publication.name"] ?? "",
    availabilityCheckEnabled
  );
  const slotAvailabilityStatus = useCdcSourceAvailabilityStatus(
    "slot",
    config["slot.name"] ?? "",
    availabilityCheckEnabled
  );
  const hasAvailabilityConflict =
    open &&
    !editConnectorName &&
    databaseType === "POSTGRESQL" &&
    [publicationAvailabilityStatus, slotAvailabilityStatus].includes("unavailable");
  const databasePassword = config["database.password"] || existingDatabasePassword;
  const sourceDatabaseTest = useDatabaseConnectionTest(
    getSourceDatabaseConnectionTestInput(databaseType, config, databasePassword)
  );
  const databaseConnectionStatus = sourceDatabaseTest.status;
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
      "connector.class": getCdcSourceConnectorClass(selectedType),
    });
  };

  const reset = () => {
    setDatabaseType("");
    setStep(1);
    setConfig({});
    setInitialConfig({});
    setShowPreview(false);
    setConfirmationOpen(false);
    setExistingDatabasePassword("");
  };

  const runConnectionTest = sourceDatabaseTest.run;

  const uploadSslFile = async (file: File, field: TCdcSslField, signal?: AbortSignal) => {
    const sourceField = {
      sslRootCert: "database.sslrootcert",
      sslCert: "database.sslcert",
      sslKey: "database.sslkey",
    }[field];

    setIsUploadingSslFile(true);

    try {
      const path = await sslUploadMutation.mutateAsync({ file, target: "POSTGRESQL", signal });
      setConfig((current) => ({
        ...current,
        [sourceField]: path,
      }));
      toast.success("SSL file uploaded successfully");
      return path;
    } catch (error) {
      if (error instanceof CdcSslUploadFailure && error.kind === "cancelled") return undefined;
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

    const { name, ...settings } = config;

    try {
      await sourceSaveMutation.mutateAsync({
        mode: editConnectorName ? "update" : "create",
        name: editConnectorName ?? name ?? "",
        databaseType: databaseType || "POSTGRESQL",
        settings,
        ...(editConnectorName && existingDatabasePassword
          ? { retainedPassword: existingDatabasePassword }
          : {}),
      });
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
  const [kafkaSubmissionUnconfirmed, setKafkaSubmissionUnconfirmed] = useState(false);
  const [config, setConfig] = useState<Record<string, string>>(POSTGRES_DESTINATION_DEFAULTS);
  const [initialConfig, setInitialConfig] = useState<Record<string, string>>(
    POSTGRES_DESTINATION_DEFAULTS
  );
  const databaseDestinationSaveMutation = useCdcDatabaseDestinationSaveMutation();
  const sinkConnectorMutation = databaseDestinationSaveMutation;
  const kafkaConnectorMutation = useCdcKafkaSaveMutation();
  const updateSinkConnectorMutation = databaseDestinationSaveMutation;
  const updateKafkaConnectorMutation = kafkaConnectorMutation;
  const sslUploadMutation = useCdcSslUploadMutation();
  const [isUploadingSslFile, setIsUploadingSslFile] = useState(false);
  const [existingDestinationPassword, setExistingDestinationPassword] = useState("");
  const { data: editConfigData } = useCdcDestinationDraft(
    editConnectorName ?? "",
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
    const databaseDraft = editConfigData.kind === "database" ? editConfigData : null;
    const nextConfig: Record<string, string> = {
      ...editConfigData.settings,
      name: editConfigData.name,
      "source.connector.name":
        editConfigData.settings["source.connector.name"] ?? editSourceName ?? "",
    };
    const isKafka = !databaseDraft;
    const editFormConfig = isKafka
      ? {
          ...nextConfig,
          "destination.type": "kafka",
        }
      : {
          ...databaseDraft.settings,
          name: databaseDraft.name,
          "source.connector.name":
            databaseDraft.settings["source.connector.name"] ?? editSourceName ?? "",
        };

    setLoadedEditConfig({ data: editConfigData, sourceName: editSourceName });
    setConfig(editFormConfig);
    setInitialConfig(editFormConfig);
    setExistingDestinationPassword(
      editConfigData.kind === "database" ? (editConfigData.retainedPassword ?? "") : ""
    );
    setDatabaseType(
      editConfigData.kind === "database" ? editConfigData.databaseType : "POSTGRESQL"
    );
    setStep(1);
  } else if (!open && loadedEditConfig) {
    setLoadedEditConfig(null);
    setInitialConfig(POSTGRES_DESTINATION_DEFAULTS);
    setExistingDestinationPassword("");
  }

  const profile = databaseType ? DESTINATION_DATABASE_PROFILES[databaseType] : undefined;
  const isKafkaDestination = config["destination.type"] === "kafka";
  const effectiveDatabaseConfig = existingDestinationPassword
    ? {
        ...config,
        [databaseType === "CLICKHOUSE" ? "password" : "connection.password"]:
          config[databaseType === "CLICKHOUSE" ? "password" : "connection.password"] ||
          existingDestinationPassword,
      }
    : config;
  const destinationDatabaseTest = useDatabaseConnectionTest(
    getDestinationDatabaseConnectionTestInput(databaseType, effectiveDatabaseConfig)
  );
  const configuredKafkaServiceTest = useConfiguredKafkaServiceTest(
    getKafkaConnectionFingerprint(config)
  );
  const connectionStatus = destinationDatabaseTest.status;
  const kafkaConnectionStatus = configuredKafkaServiceTest.status;
  const steps = isKafkaDestination
    ? DATABASE_AWARE_KAFKA_STEPS
    : (profile?.steps ?? DATABASE_AWARE_DESTINATION_STEPS);
  const activeStep = steps[step - 1];
  const shouldLoadSourceDetails =
    (isKafkaDestination || step === 4) && Boolean(config["source.connector.name"]?.trim());
  const { sourceOptions, sourceNode, sourceTopics, sourceTables, isLoadingSourceDetails } =
    useCdcDestinationSourceContext(config["source.connector.name"] ?? "", shouldLoadSourceDetails);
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
    editConnectorName && editConfigData?.kind === "kafka" ? editConfigData.settings : undefined;
  const stepCompletion = steps.map((item) => {
    const isComplete = isDestinationStepComplete(
      item.key,
      isKafkaDestination,
      databaseType,
      isKafkaDestination ? config : effectiveDatabaseConfig,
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

  const runKafkaConnectionTest = configuredKafkaServiceTest.run;
  const runConnectionTest = destinationDatabaseTest.run;

  const uploadSslFile = async (
    file: File,
    field: TCdcSslField,
    target: TCdcSslUploadTarget = "CLICKHOUSE",
    configField: string = field,
    signal?: AbortSignal
  ) => {
    setIsUploadingSslFile(true);

    try {
      const path = await sslUploadMutation.mutateAsync({ file, target, signal });
      setConfig((current) => ({
        ...current,
        [configField]: path,
      }));
      toast.success("SSL file uploaded successfully");
      return path;
    } catch (error) {
      if (error instanceof CdcSslUploadFailure && error.kind === "cancelled") return undefined;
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
    setExistingDestinationPassword("");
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
    if (destinationType === "database") setDatabaseType(selectedDatabaseType);
    setConfig(
      destinationType === "kafka"
        ? { ...KAFKA_DESTINATION_DEFAULTS, "source.connector.name": sourceName }
        : { ...getDestinationDefaults(selectedDatabaseType), "source.connector.name": sourceName }
    );
  };

  const reset = () => {
    setDatabaseType("POSTGRESQL");
    setExistingDestinationPassword("");
    setKafkaSubmissionUnconfirmed(false);
    setStep(1);
    setShowPreview(false);
    setConfirmationOpen(false);
    setConfig(POSTGRES_DESTINATION_DEFAULTS);
    setInitialConfig(POSTGRES_DESTINATION_DEFAULTS);
  };

  const handleCreate = async () => {
    if (!isFormComplete) {
      toast.error("Complete all required fields before creating the destination connector");
      return;
    }

    if (isKafkaDestination) {
      if (kafkaSubmissionUnconfirmed) {
        toast.error("Check whether the Kafka connector exists before trying again");
        return;
      }
      const { name, "connect.url": connectUrl, ...settings } = config;
      const secretIntents = getCdcKafkaSecretIntents(settings);
      for (const key of CDC_KAFKA_SECRET_KEYS) delete settings[key];

      try {
        await kafkaConnectorMutation.mutateAsync({
          mode: editConnectorName ? "update" : "create",
          name: editConnectorName ?? name ?? "",
          connectUrl,
          settings,
          secretIntents,
          ...(editConfigData?.kind === "kafka"
            ? { retainedSecrets: editConfigData.retainedSecrets }
            : {}),
          sourceDatabaseType: sourceNode?.databaseType ?? "",
          sourceTable: sourceTables[0] ?? "",
        });
        toast.success(
          editConnectorName
            ? "Kafka destination connector updated successfully"
            : "Kafka destination connector created successfully"
        );
        reset();
        onOpenChange(false);
      } catch (error) {
        if (error instanceof CdcKafkaFailure && error.kind === "confirmation-cancelled") return;
        if (error instanceof CdcKafkaFailure && error.kind === "timeout") {
          setKafkaSubmissionUnconfirmed(true);
          setConfirmationOpen(false);
          setShowPreview(false);
          toast.error("Kafka connector submitted but not confirmed", {
            description: "Check the connector list before creating it again.",
          });
          return;
        }
        const { title, issues } = getCdcCreationErrorDetails(
          error,
          editConnectorName
            ? "Failed to update Kafka destination connector"
            : "Failed to create Kafka destination connector",
          KAFKA_DESTINATION_CONFIG_STEPS
        );
        toast.error(title, { description: issues.join("\n") });
      }
      return;
    }

    const { name, ...settings } = config;

    try {
      await databaseDestinationSaveMutation.mutateAsync({
        mode: editConnectorName ? "update" : "create",
        name: editConnectorName ?? name ?? "",
        databaseType: databaseType || "POSTGRESQL",
        settings,
        ...(editConnectorName && existingDestinationPassword
          ? { retainedPassword: existingDestinationPassword }
          : {}),
      });
      const destinationLabel =
        databaseType === "CLICKHOUSE" ? "ClickHouse destination" : "Destination";
      toast.success(
        `${destinationLabel} connector ${editConnectorName ? "updated" : "created"} successfully`
      );
      reset();
      onOpenChange(false);
    } catch (error) {
      const { title, issues } = getCdcCreationErrorDetails(
        error,
        databaseType === "CLICKHOUSE"
          ? "Failed to create ClickHouse destination connector"
          : "Failed to create destination connector",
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
    kafkaSubmissionUnconfirmed,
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

function getDestinationDatabaseConnectionTestInput(
  databaseType: DestinationDatabaseType | "",
  config: Record<string, string>
): DatabaseConnectionTestInput {
  const isClickHouse = databaseType === "CLICKHOUSE";
  const supportsSsl = isClickHouse || databaseType === "POSTGRESQL";

  return {
    databaseType,
    host: isClickHouse ? (config.hostname ?? "") : (config["database.host"] ?? ""),
    port: isClickHouse ? (config.port ?? "") : (config["database.port"] ?? ""),
    databaseName: isClickHouse ? (config.database ?? "") : (config["database.name"] ?? ""),
    username: isClickHouse ? (config.username ?? "") : (config["connection.username"] ?? ""),
    password: isClickHouse ? (config.password ?? "") : (config["connection.password"] ?? ""),
    ...(supportsSsl
      ? {
          ssl: config.ssl === "true",
          sslMode: config.sslMode ?? (isClickHouse ? "STRICT" : "prefer"),
          sslRootCert: config.sslRootCert,
          sslCert: config.sslCert,
          sslKey: config.sslKey,
        }
      : {}),
  };
}

function getKafkaConnectionFingerprint(config: Record<string, string>): ConnectionFingerprintInput {
  return {
    bootstrapServers: config["target.cluster.bootstrap.servers"],
    securityProtocol: config["target.cluster.security.protocol"],
    saslMechanism: config["target.cluster.sasl.mechanism"],
    saslUsername: config["target.cluster.sasl.username"],
    saslPassword: config["target.cluster.sasl.password"],
    useMtls: config["ui.use_mtls"],
    truststoreLocation: config["target.cluster.ssl.truststore.location"],
    truststorePassword: config["target.cluster.ssl.truststore.password"],
    truststoreType: config["target.cluster.ssl.truststore.type"],
    endpointIdentification: config["target.cluster.ssl.endpoint.identification.algorithm"],
    keystoreLocation: config["target.cluster.ssl.keystore.location"],
    keystoreType: config["target.cluster.ssl.keystore.type"],
    keystorePassword: config["target.cluster.ssl.keystore.password"],
    keyPassword: config["target.cluster.ssl.key.password"],
  };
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
