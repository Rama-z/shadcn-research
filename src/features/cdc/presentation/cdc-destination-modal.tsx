import { Button, Input } from "@/components";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import SelectDropdown from "@/components/composite/select-dropdown";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, ChevronUp, Eye, EyeOff, Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  DESTINATION_DATABASE_PROFILES as DATABASE_PROFILES,
  KAFKA_DESTINATION_DEFAULTS,
  DESTINATION_STEPPER_TOOLTIPS,
  KAFKA_STEPPER_TOOLTIPS,
} from "./cdc-form.constants";
import { useDatabaseAwareDestinationConnectorModal } from "./cdc-form.hooks";
import { isKafkaBootstrapServersValid } from "./cdc-kafka-validation";
import type {
  DatabaseAwareDestinationModalProps,
  DestinationDatabaseType,
  DestinationStep,
  DestinationStepKey,
  TCdcSslField,
} from "./cdc-form.types";
import OptionsIcon from "./option-icon";
import { ResetFormPopover } from "./reset-form-popover";
import { SslFileUploadField } from "./ssl-file-upload-field";
import type { SslFileUploadHandler } from "./ssl-file-upload-field";

/**
 * The database-aware destination modal is shared by the connector list and
 * connector detail pages so Create and Edit follow the same flow.
 */
function hasConfigChanges(initialConfig: Record<string, string>, config: Record<string, string>) {
  const keys = new Set([...Object.keys(initialConfig), ...Object.keys(config)]);

  return [...keys].some((key) => (initialConfig[key] ?? "") !== (config[key] ?? ""));
}

function getKafkaSslConfigField(field: TCdcSslField) {
  return field === "sslRootCert"
    ? "target.cluster.ssl.truststore.location"
    : "target.cluster.ssl.keystore.location";
}

type KafkaSecurityProtocol = "PLAINTEXT" | "SSL" | "SASL_PLAINTEXT" | "SASL_SSL";

const KAFKA_SECURITY_MODE_OPTIONS = [
  { value: "PLAINTEXT", label: "PLAINTEXT" },
  { value: "SSL", label: "SSL" },
  { value: "SASL_PLAINTEXT", label: "SASL_PLAINTEXT" },
  { value: "SASL_SSL", label: "SASL_SSL" },
];

function isKafkaSecurityProtocol(value: string): value is KafkaSecurityProtocol {
  return KAFKA_SECURITY_MODE_OPTIONS.some((option) => option.value === value);
}

export function DatabaseAwareDestinationConnectorModal({
  open,
  onOpenChange,
  editConnectorName,
  editSourceName,
}: DatabaseAwareDestinationModalProps) {
  const [discardConfirmationOpen, setDiscardConfirmationOpen] = useState(false);
  const bypassCloseGuardRef = useRef(false);
  const handleHookOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) bypassCloseGuardRef.current = true;
    onOpenChange(nextOpen);
  };

  useEffect(() => {
    if (open) bypassCloseGuardRef.current = false;
  }, [open]);

  const {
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
    databaseOptions: destinationDatabaseOptions,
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
    isKafkaConnectionComplete,
  } = useDatabaseAwareDestinationConnectorModal({
    open,
    onOpenChange: handleHookOpenChange,
    editConnectorName,
    editSourceName,
  });
  const isPostgresOrMysqlEditMode =
    Boolean(editConnectorName) &&
    !isKafkaDestination &&
    (databaseType === "POSTGRESQL" ||
      databaseType === "MYSQL" ||
      databaseType === "MARIADB" ||
      databaseType === "SQLSERVER" ||
      databaseType === "ORACLEDB" ||
      databaseType === "CLICKHOUSE");
  const isKafkaEditMode = Boolean(editConnectorName) && isKafkaDestination;
  const uploadKafkaSslFile: SslFileUploadHandler = (file, field, signal) =>
    uploadSslFile(file, field, "KAFKA_TARGET", getKafkaSslConfigField(field), signal);
  const uploadClickHouseSslFile: SslFileUploadHandler = (file, field, signal) =>
    uploadSslFile(file, field, "CLICKHOUSE", field, signal);
  const uploadPostgresSslFile: SslFileUploadHandler = (file, field, signal) =>
    uploadSslFile(file, field, "POSTGRESQL", field, signal);

  const hasUnsavedChanges = hasConfigChanges(initialConfig, config);
  const isKafkaSavePending = isKafkaDestination && kafkaConnectorMutation.isPending;
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || bypassCloseGuardRef.current) {
      bypassCloseGuardRef.current = false;
      onOpenChange(nextOpen);
      return;
    }

    if (isKafkaSavePending || hasUnsavedChanges) {
      setDiscardConfirmationOpen(true);
      return;
    }

    onOpenChange(false);
  };

  const closeAndKeepForm = () => {
    setDiscardConfirmationOpen(false);
    bypassCloseGuardRef.current = true;
    onOpenChange(false);
  };

  const clearAndCloseForm = () => {
    if (isKafkaSavePending) kafkaConnectorMutation.stopConfirmation();
    else reset();
    setDiscardConfirmationOpen(false);
    bypassCloseGuardRef.current = true;
    onOpenChange(false);
  };

  if (discardConfirmationOpen) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex flex-col sm:max-w-[560px]"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {isKafkaSavePending
                ? "Stop Waiting for Confirmation?"
                : editConnectorName
                  ? "Discard Changes?"
                  : "Keep Your Progress?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-base">
            {isKafkaSavePending
              ? "The Kafka request may already have been accepted. Closing will stop confirmation, not undo the request."
              : editConnectorName
                ? "This destination has unsaved changes. Do you want to keep editing or discard them?"
                : "This destination form has unsaved information. Do you want to keep it for later or clear the entire form?"}
          </p>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={clearAndCloseForm}>
              {isKafkaSavePending
                ? "Stop Waiting & Close"
                : editConnectorName
                  ? "Discard Changes"
                  : "Clear Form"}
            </Button>
            <Button
              className="bg-general-primary text-primary-foreground"
              onClick={
                isKafkaSavePending ? () => setDiscardConfirmationOpen(false) : closeAndKeepForm
              }
            >
              {isKafkaSavePending
                ? "Keep Waiting"
                : editConnectorName
                  ? "Keep Editing"
                  : "Keep Form"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (confirmationOpen) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex flex-col sm:max-w-[560px]"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {editConnectorName ? "Ready to Edit?" : "Ready to Create?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-base">
            {editConnectorName
              ? "This action will update the destination connector based on the information you’ve provided."
              : "This action will create a new destination connector based on the information you’ve provided."}
          </p>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setConfirmationOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-general-primary text-primary-foreground"
              disabled={
                !isFormComplete ||
                kafkaSubmissionUnconfirmed ||
                sinkConnectorMutation.isPending ||
                kafkaConnectorMutation.isPending ||
                updateSinkConnectorMutation.isPending ||
                updateKafkaConnectorMutation.isPending
              }
              onClick={() => void handleCreate()}
            >
              {sinkConnectorMutation.isPending ||
              kafkaConnectorMutation.isPending ||
              updateSinkConnectorMutation.isPending ||
              updateKafkaConnectorMutation.isPending
                ? editConnectorName
                  ? "Saving..."
                  : "Creating..."
                : editConnectorName
                  ? "Save"
                  : "Yes, Create Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (showPreview) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex max-h-[92vh] flex-col overflow-hidden sm:max-w-[700px]"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
          </DialogHeader>
          <DestinationDraftPreview databaseType={databaseType} config={config} />
          <DialogFooter className="w-full shrink-0 border-t pt-4">
            <Button variant="outline" onClick={() => setShowPreview(false)}>
              Back
            </Button>
            <Button
              className="bg-general-primary text-primary-foreground"
              disabled={!isFormComplete || kafkaSubmissionUnconfirmed}
              onClick={() => setConfirmationOpen(true)}
            >
              {editConnectorName ? "Edit" : "Create Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[92vh] flex-col overflow-hidden sm:max-w-[700px]"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            {editConnectorName ? "Edit Destination" : "Create New Destination"}
          </DialogTitle>
        </DialogHeader>
        {kafkaSubmissionUnconfirmed && (
          <p role="alert" className="text-sm text-amber-700">
            The Kafka request may have been accepted. Check the connector list before creating it
            again.
          </p>
        )}

        <DestinationStepper
          steps={steps}
          currentStep={step}
          tooltips={
            isKafkaDestination
              ? KAFKA_STEPPER_TOOLTIPS
              : databaseType === "CLICKHOUSE"
                ? {
                    ...DESTINATION_STEPPER_TOOLTIPS,
                    write: "Specify the ClickHouse target table that will receive CDC data.",
                  }
                : DESTINATION_STEPPER_TOOLTIPS
          }
          completedSteps={stepCompletion}
          onStepChange={setStep}
        />

        <div className="min-h-0 flex-1 overflow-y-auto py-4 pr-1">
          {activeStep?.key === "identity" && isKafkaDestination ? (
            <KafkaSourceContextStep
              config={config}
              onChange={updateConfig}
              onDestinationTypeChange={selectDestinationType}
              sourceOptions={sourceOptions}
              sourceNode={sourceNode}
              sourceTables={sourceTables}
              isLoading={isLoadingSourceDetails}
              isEditMode={isKafkaEditMode}
            />
          ) : activeStep?.key === "identity" ? (
            <DatabaseDestinationIdentityStep
              config={config}
              databaseType={databaseType}
              sourceOptions={sourceOptions}
              databaseOptions={destinationDatabaseOptions}
              isEditMode={isPostgresOrMysqlEditMode}
              onChange={updateConfig}
              onDestinationTypeChange={selectDestinationType}
              onDatabaseTypeChange={selectDatabase}
            />
          ) : null}

          {isKafkaDestination && activeStep?.key === "connection" && (
            <KafkaTargetDestinationStep
              config={config}
              onChange={updateConfig}
              isEditMode={isKafkaEditMode}
              connectionStatus={kafkaConnectionStatus}
              canRunTest={isKafkaConnectionComplete}
              onRunTest={() => void runKafkaConnectionTest()}
              onUploadSslFile={uploadKafkaSslFile}
              isSslFileUploading={isUploadingSslFile}
            />
          )}
          {isKafkaDestination && activeStep?.key === "write" && (
            <KafkaOutputFormatStep config={config} />
          )}
          {!isKafkaDestination && (
            <DatabaseDestinationStep
              step={activeStep?.key}
              databaseType={databaseType}
              config={config}
              connectionStatus={connectionStatus}
              sourceTables={sourceTables}
              sourceTopics={sourceTopics}
              isLoadingSourceDetails={isLoadingSourceDetails}
              isEditMode={isPostgresOrMysqlEditMode}
              isSslFileUploading={isUploadingSslFile}
              onChange={updateConfig}
              onRunConnectionTest={() => void runConnectionTest()}
              onUploadClickHouseSslFile={uploadClickHouseSslFile}
              onUploadPostgresSslFile={uploadPostgresSslFile}
            />
          )}
        </div>

        <DialogFooter className="flex w-full shrink-0 justify-between border-t pt-4 sm:justify-between">
          <ResetFormPopover onReset={reset} />
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((value) => value - 1)}
            >
              Back
            </Button>
            <Button
              className="bg-general-primary text-primary-foreground"
              disabled={
                !stepCompletion[step - 1] || (step === steps.length && kafkaSubmissionUnconfirmed)
              }
              onClick={() => {
                if (step === steps.length) setShowPreview(true);
                else setStep((value) => value + 1);
              }}
            >
              {step === steps.length ? "Preview" : "Next"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DatabaseDestinationIdentityStep({
  config,
  databaseType,
  sourceOptions,
  databaseOptions,
  isEditMode,
  onChange,
  onDestinationTypeChange,
  onDatabaseTypeChange,
}: {
  config: Record<string, string>;
  databaseType: DestinationDatabaseType | "";
  sourceOptions: Array<{ value: string; label: string }>;
  databaseOptions: Array<{
    value: DestinationDatabaseType;
    label: string;
    icon: string;
    iconColor: string;
  }>;
  isEditMode: boolean;
  onChange: (key: string, value: string) => void;
  onDestinationTypeChange: (value: string) => void;
  onDatabaseTypeChange: (value: string) => void;
}) {
  return (
    <div className="space-y-4">
      <DestinationField
        label="Choose Source Name"
        required
        tooltip="Select the source connector that will feed this destination. Source topic and metadata are taken from this selection."
      >
        <SelectDropdown
          value={config["source.connector.name"] ?? ""}
          onChange={(value) => onChange("source.connector.name", value)}
          placeholder="Select source connector"
          options={sourceOptions}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
      <DestinationField
        label="Destination Type"
        required
        tooltip="Choose whether data will be sent to a database or Kafka. For this form, choose Database."
      >
        <SelectDropdown
          value={config["destination.type"] ?? "database"}
          onChange={onDestinationTypeChange}
          options={[
            { value: "database", label: "Database" },
            { value: "kafka", label: "Kafka" },
          ]}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
      <DestinationField
        label="Database Type"
        required
        tooltip="Select the destination database type that will receive CDC data."
      >
        <SelectDropdown
          value={databaseType}
          onChange={onDatabaseTypeChange}
          placeholder="Select destination database type"
          options={databaseOptions.map(({ icon, iconColor, ...option }) => ({
            ...option,
            icon: <OptionsIcon value={icon} color={iconColor} />,
          }))}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
      <DestinationInput
        label="Destination Connector Name"
        value={config.name ?? ""}
        onChange={(value) => onChange("name", value)}
        placeholder="postgres-citus-dest-orders"
        readOnly={isEditMode}
        tooltip="Unique name for the destination connector used in monitoring and connector actions."
      />
      <ExtraFields>
        <DestinationInput
          label="Task Max"
          type="number"
          optional
          value={config["tasks.max"] ?? ""}
          onChange={(value) => onChange("tasks.max", value)}
          placeholder="1"
          tooltip="Number of parallel tasks used by the destination connector. Start with 1 for easier monitoring."
        />
        {(databaseType === "MARIADB" || databaseType === "MYSQL") && (
          <DestinationInput
            label="JDBC URL Options"
            optional
            value={config["jdbc.options"] ?? ""}
            onChange={(value) => onChange("jdbc.options", value)}
            placeholder="useSSL=false&allowPublicKeyRetrieval=true"
            tooltip="Additional JDBC URL parameters for the destination database connection."
          />
        )}
      </ExtraFields>
    </div>
  );
}

function DatabaseDestinationStep({
  step,
  databaseType,
  config,
  connectionStatus,
  sourceTables,
  sourceTopics,
  isLoadingSourceDetails,
  isEditMode,
  isSslFileUploading,
  onChange,
  onRunConnectionTest,
  onUploadClickHouseSslFile,
  onUploadPostgresSslFile,
}: {
  step: DestinationStepKey | undefined;
  databaseType: DestinationDatabaseType | "";
  config: Record<string, string>;
  connectionStatus: "idle" | "testing" | "connected" | "failed";
  sourceTables: readonly string[];
  sourceTopics: readonly string[];
  isLoadingSourceDetails: boolean;
  isEditMode: boolean;
  isSslFileUploading: boolean;
  onChange: (key: string, value: string) => void;
  onRunConnectionTest: () => void;
  onUploadClickHouseSslFile: SslFileUploadHandler;
  onUploadPostgresSslFile: SslFileUploadHandler;
}) {
  if (!databaseType || step === "identity") return null;

  if (step === "connection") {
    const canRunTest =
      databaseType === "CLICKHOUSE"
        ? [config.hostname, config.port, config.database, config.username, config.password].every(
            Boolean
          )
        : [
            config["database.host"],
            config["database.port"],
            config["database.name"],
            config["connection.username"],
            config["connection.password"],
          ].every(Boolean);

    return (
      <div className="space-y-4">
        <DestinationConnectionTest
          status={connectionStatus}
          canRunTest={canRunTest}
          onRunTest={onRunConnectionTest}
        />
        {databaseType === "CLICKHOUSE" ? (
          <ClickHouseConnectionStep
            config={config}
            onChange={onChange}
            onUploadSslFile={onUploadClickHouseSslFile}
            isSslFileUploading={isSslFileUploading}
          />
        ) : (
          <DatabaseConnectionStep
            config={config}
            onChange={onChange}
            databaseType={databaseType}
            onUploadSslFile={onUploadPostgresSslFile}
            isSslFileUploading={isSslFileUploading}
          />
        )}
      </div>
    );
  }

  if (step === "write") {
    return databaseType === "CLICKHOUSE" ? (
      <ClickHouseWriteStep config={config} onChange={onChange} />
    ) : (
      <PostgreSqlWriteStep config={config} onChange={onChange} showTooltips />
    );
  }

  if (step === "inherited") {
    return (
      <InheritedSourceStep
        config={config}
        onChange={onChange}
        sourceTables={sourceTables}
        sourceTopics={sourceTopics}
        isLoading={isLoadingSourceDetails}
        isEditMode={isEditMode}
      />
    );
  }

  return null;
}

function KafkaSourceContextStep({
  config,
  onChange,
  onDestinationTypeChange,
  sourceOptions,
  sourceNode,
  sourceTables,
  isLoading,
  isEditMode,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onDestinationTypeChange: (value: string) => void;
  sourceOptions: { value: string; label: string }[];
  sourceNode: { databaseType: string } | undefined;
  sourceTables: readonly string[];
  isLoading: boolean;
  isEditMode: boolean;
}) {
  return (
    <div className="space-y-4">
      <DestinationField
        label="Choose Source Name"
        required
        tooltip="Select the source connector to send to Kafka target. The system will automatically load its topic and source metadata."
      >
        <SelectDropdown
          value={config["source.connector.name"] ?? ""}
          onChange={(value) => onChange("source.connector.name", value)}
          placeholder="Select source connector"
          options={sourceOptions}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
      <DestinationField
        label="Destination Type"
        required
        tooltip="Choose the destination type. For this form, select Kafka."
      >
        <SelectDropdown
          value="kafka"
          onChange={onDestinationTypeChange}
          options={[
            { value: "database", label: "Database" },
            { value: "kafka", label: "Kafka" },
          ]}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
      <DestinationInput
        label="Source Connector Name"
        readOnly
        value={config["source.connector.name"] ?? ""}
        onChange={() => undefined}
        placeholder="Selected source connector"
        tooltip="Name of the source connector that provides the data. This field is informational and should not be edited."
      />
      <DestinationInput
        label="Source DB Type"
        readOnly
        value={sourceNode?.databaseType ?? ""}
        onChange={() => undefined}
        placeholder={isLoading ? "Loading source details..." : "Source database type"}
        tooltip="Source database type that produced the CDC event, such as PostgreSQL, MySQL, MariaDB, SQL Server, or Oracle."
      />
      <DestinationInput
        label="Source Collection / Table"
        readOnly
        value={sourceTables[0] ?? ""}
        onChange={() => undefined}
        placeholder={isLoading ? "Loading source details..." : "Source table or collection"}
        tooltip="Source table or collection whose data will be sent to the Kafka target."
      />
      <DestinationInput
        label="Source Topic"
        readOnly
        value={config.topics ?? ""}
        onChange={() => undefined}
        placeholder={isLoading ? "Loading source details..." : "No source topic found"}
        tooltip="Kafka topic loaded automatically from the selected source connector. This field cannot be edited."
      />
    </div>
  );
}

function KafkaTargetDestinationStep({
  config,
  onChange,
  isEditMode,
  connectionStatus,
  canRunTest,
  onRunTest,
  onUploadSslFile,
  isSslFileUploading,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  isEditMode: boolean;
  connectionStatus: "idle" | "testing" | "connected" | "failed";
  canRunTest: boolean;
  onRunTest: () => void;
  onUploadSslFile: SslFileUploadHandler;
  isSslFileUploading: boolean;
}) {
  const bootstrapServers = config["target.cluster.bootstrap.servers"] ?? "";
  const hasBootstrapServersFormatError =
    Boolean(bootstrapServers.trim()) && !isKafkaBootstrapServersValid(bootstrapServers);

  return (
    <div className="space-y-4">
      <KafkaConnectionTest
        status={connectionStatus}
        canRunTest={canRunTest}
        onRunTest={onRunTest}
      />
      <DestinationInput
        label="Connector Name"
        value={config.name ?? ""}
        onChange={(value) => onChange("name", value)}
        placeholder="mirror-orders-to-kafka-analytics"
        readOnly={isEditMode}
        tooltip="Unique Kafka-to-Kafka connector name created in Kafka Connect."
      />
      <DestinationInput
        label="Target Cluster Bootstrap Servers"
        value={config["target.cluster.bootstrap.servers"] ?? ""}
        onChange={(value) => onChange("target.cluster.bootstrap.servers", value)}
        placeholder="kafka1:9092,kafka2:9092,kafka3:9092"
        tooltip="Kafka target broker address. You can enter one or multiple brokers separated by commas."
      />
      {hasBootstrapServersFormatError && (
        <p className="text-destructive -mt-2 text-xs font-medium" role="alert">
          Use host:port format and separate multiple brokers with commas. Example:
          kafka1:9092,kafka2:9092.
        </p>
      )}
      <DestinationInput
        label="Task Max"
        type="number"
        min={1}
        value={config["tasks.max"] ?? ""}
        onChange={(value) => onChange("tasks.max", value)}
        placeholder="1"
        tooltip="Number of parallel tasks used by the Kafka destination connector."
      />
      <KafkaSecurityCertificateFields
        config={config}
        onChange={onChange}
        isEditMode={isEditMode}
        onUploadSslFile={onUploadSslFile}
        isSslFileUploading={isSslFileUploading}
      />
    </div>
  );
}

function KafkaSecurityCertificateFields({
  config,
  onChange,
  isEditMode,
  onUploadSslFile,
  isSslFileUploading,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  isEditMode: boolean;
  onUploadSslFile: SslFileUploadHandler;
  isSslFileUploading: boolean;
}) {
  const securityProtocol = config["target.cluster.security.protocol"] ?? "PLAINTEXT";
  const usesSasl = securityProtocol === "SASL_PLAINTEXT" || securityProtocol === "SASL_SSL";
  const usesSsl = securityProtocol === "SSL" || securityProtocol === "SASL_SSL";
  const mtlsValue = config["ui.use_mtls"] || KAFKA_DESTINATION_DEFAULTS["ui.use_mtls"] || "true";
  const usesMtls = usesSsl && mtlsValue === "true";
  const initialSecurityProtocol = isKafkaSecurityProtocol(securityProtocol)
    ? securityProtocol
    : "PLAINTEXT";
  const [sslToggleEnabled, setSslToggleEnabled] = useState(initialSecurityProtocol !== "PLAINTEXT");
  const previousSecurityProtocolRef = useRef<KafkaSecurityProtocol>(
    initialSecurityProtocol === "PLAINTEXT" ? "SSL" : initialSecurityProtocol
  );
  const secretPlaceholder = isEditMode
    ? "Leave blank to keep the existing password"
    : "Enter password";

  useEffect(() => {
    if (config["destination.type"] !== "kafka") {
      previousSecurityProtocolRef.current = "SSL";
      return;
    }

    if (sslToggleEnabled && isKafkaSecurityProtocol(securityProtocol)) {
      previousSecurityProtocolRef.current = securityProtocol;
    }
  }, [config, securityProtocol, sslToggleEnabled]);

  const handleSecurityProtocolChange = (value: string) => {
    if (isKafkaSecurityProtocol(value)) {
      previousSecurityProtocolRef.current = value;
    }

    onChange("target.cluster.security.protocol", value);
  };

  const toggleSsl = () => {
    if (sslToggleEnabled) {
      if (isKafkaSecurityProtocol(securityProtocol)) {
        previousSecurityProtocolRef.current = securityProtocol;
      }
      setSslToggleEnabled(false);
      onChange("target.cluster.security.protocol", "PLAINTEXT");
      return;
    }

    setSslToggleEnabled(true);
    onChange("target.cluster.security.protocol", previousSecurityProtocolRef.current);
  };

  const securityModeOptions = sslToggleEnabled
    ? KAFKA_SECURITY_MODE_OPTIONS
    : [{ value: "PLAINTEXT", label: "PLAINTEXT" }];

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="text-sm font-semibold">Security Certificate</h3>
        <p className="text-muted-foreground mt-1 text-xs">
          Configure authentication and certificates for the target Kafka cluster.
        </p>
      </div>

      <DestinationField
        label="Use SSL"
        optional
        tooltip="Enable SSL for the target Kafka connection. The current SASL mode is preserved when SSL is toggled."
      >
        <button
          type="button"
          role="switch"
          aria-label="Use SSL"
          aria-checked={sslToggleEnabled}
          onClick={toggleSsl}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors",
            sslToggleEnabled
              ? "border-red-400 bg-red-50/70"
              : "border-border bg-muted/20 hover:bg-muted/40"
          )}
        >
          <span className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors",
                sslToggleEnabled ? "bg-red-500" : "bg-muted-foreground/40"
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                  sslToggleEnabled ? "translate-x-5" : "translate-x-0"
                )}
              />
            </span>
            <span className="text-sm font-medium">
              {sslToggleEnabled ? "SSL enabled" : "SSL disabled"}
            </span>
          </span>
          <span className="text-muted-foreground text-xs">{sslToggleEnabled ? "On" : "Off"}</span>
        </button>
      </DestinationField>

      <DestinationField
        label="Target Kafka Security Mode"
        required
        tooltip="When SSL is disabled, only PLAINTEXT is available. Enable SSL to access all Kafka security modes."
      >
        <SelectDropdown
          value={securityProtocol}
          onChange={handleSecurityProtocolChange}
          options={securityModeOptions}
        />
      </DestinationField>

      {usesSasl && (
        <>
          <DestinationField
            label="Target SASL Mechanism"
            required
            tooltip="SASL login mechanism used to authenticate to the target Kafka cluster."
          >
            <SelectDropdown
              value={config["target.cluster.sasl.mechanism"] ?? "PLAIN"}
              onChange={(value) => onChange("target.cluster.sasl.mechanism", value)}
              options={[
                { value: "PLAIN", label: "PLAIN" },
                { value: "SCRAM-SHA-256", label: "SCRAM-SHA-256" },
                { value: "SCRAM-SHA-512", label: "SCRAM-SHA-512" },
              ]}
            />
          </DestinationField>
          <DestinationInput
            label="Target SASL Username"
            value={config["target.cluster.sasl.username"] ?? ""}
            onChange={(value) => onChange("target.cluster.sasl.username", value)}
            placeholder="cdc_user"
            tooltip="Username used to authenticate to the target Kafka cluster."
          />
          <DestinationInput
            label="Target SASL Password"
            type="password"
            value={config["target.cluster.sasl.password"] ?? ""}
            onChange={(value) => onChange("target.cluster.sasl.password", value)}
            placeholder={secretPlaceholder}
            tooltip="Sensitive password used for SASL authentication. Existing passwords are never displayed."
          />
        </>
      )}

      {usesSsl && (
        <>
          <SslFileUploadField
            field="sslRootCert"
            target="KAFKA_TARGET"
            label="Upload SSL Truststore"
            path={config["target.cluster.ssl.truststore.location"] ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
            tooltip="Upload the target Kafka truststore file to the Kafka Connect server."
          />
          <DestinationInput
            label="Target SSL Truststore Location"
            optional
            value={config["target.cluster.ssl.truststore.location"] ?? ""}
            onChange={(value) => onChange("target.cluster.ssl.truststore.location", value)}
            placeholder="/etc/kafka/secrets/kafka.client.truststore.jks"
            readOnly
            tooltip="Path to the truststore file reachable by Kafka Connect."
          />
          <DestinationInput
            label="Target SSL Truststore Password"
            type="password"
            optional
            value={config["target.cluster.ssl.truststore.password"] ?? ""}
            onChange={(value) => onChange("target.cluster.ssl.truststore.password", value)}
            placeholder={secretPlaceholder}
            tooltip="Sensitive password used to open the target Kafka truststore."
          />
          <DestinationField
            label="Target SSL Truststore Type"
            optional
            tooltip="Select the type that matches the provided truststore file."
          >
            <SelectDropdown
              value={config["target.cluster.ssl.truststore.type"] ?? "JKS"}
              onChange={(value) => onChange("target.cluster.ssl.truststore.type", value)}
              options={[
                { value: "JKS", label: "JKS" },
                { value: "PKCS12", label: "PKCS12" },
              ]}
            />
          </DestinationField>
          <DestinationField
            label="Use Client Certificate / mTLS"
            optional
            tooltip="Enable this when the target Kafka cluster requires Kafka Connect to present a client certificate."
          >
            <SelectDropdown
              value={mtlsValue}
              onChange={(value) => onChange("ui.use_mtls", value)}
              options={[
                { value: "false", label: "False" },
                { value: "true", label: "True" },
              ]}
            />
          </DestinationField>

          {usesMtls && (
            <>
              <SslFileUploadField
                field="sslCert"
                target="KAFKA_TARGET"
                label="Upload SSL Client Keystore"
                path={config["target.cluster.ssl.keystore.location"] ?? ""}
                onUploadSslFile={onUploadSslFile}
                isUploading={isSslFileUploading}
                tooltip="Upload the target Kafka client keystore file to the Kafka Connect server."
              />
              <DestinationInput
                label="Target SSL Keystore Location"
                value={config["target.cluster.ssl.keystore.location"] ?? ""}
                onChange={(value) => onChange("target.cluster.ssl.keystore.location", value)}
                placeholder="/etc/kafka/secrets/kafka.client.keystore.jks"
                readOnly
                tooltip="Path to the client keystore file reachable by Kafka Connect."
              />
              <DestinationField
                label="Target SSL Keystore Type"
                optional
                tooltip="Select the type that matches the provided keystore file."
              >
                <SelectDropdown
                  value={config["target.cluster.ssl.keystore.type"] ?? "JKS"}
                  onChange={(value) => onChange("target.cluster.ssl.keystore.type", value)}
                  options={[
                    { value: "JKS", label: "JKS" },
                    { value: "PKCS12", label: "PKCS12" },
                  ]}
                />
              </DestinationField>
              <DestinationInput
                label="Target SSL Keystore Password"
                type="password"
                value={config["target.cluster.ssl.keystore.password"] ?? ""}
                onChange={(value) => onChange("target.cluster.ssl.keystore.password", value)}
                placeholder={secretPlaceholder}
                tooltip="Sensitive password used to open the client keystore."
              />
              <DestinationInput
                label="Target SSL Key Password"
                type="password"
                value={config["target.cluster.ssl.key.password"] ?? ""}
                onChange={(value) => onChange("target.cluster.ssl.key.password", value)}
                placeholder={secretPlaceholder}
                tooltip="Sensitive password for the private key inside the client keystore."
              />
            </>
          )}

          <ExtraFields label="Additional security fields">
            <DestinationField
              label="SSL Endpoint Identification Algorithm"
              optional
              tooltip="Use https to verify that broker hostnames match their certificates. Leave blank only when explicitly approved."
            >
              <SelectDropdown
                value={config["target.cluster.ssl.endpoint.identification.algorithm"] || "disabled"}
                onChange={(value) =>
                  onChange(
                    "target.cluster.ssl.endpoint.identification.algorithm",
                    value === "disabled" ? "" : value
                  )
                }
                options={[
                  { value: "https", label: "https (recommended)" },
                  { value: "disabled", label: "Blank (hostname verification disabled)" },
                ]}
              />
            </DestinationField>
          </ExtraFields>
        </>
      )}
    </section>
  );
}

function KafkaConnectionTest({
  status,
  canRunTest,
  onRunTest,
}: {
  status: "idle" | "testing" | "connected" | "failed";
  canRunTest: boolean;
  onRunTest: () => void;
}) {
  const connected = status === "connected";
  const failed = status === "failed";

  return (
    <section
      className={cn(
        "flex items-center justify-between gap-4 rounded-lg border px-4 py-3",
        connected
          ? "border-teal-400 bg-teal-50/70"
          : failed
            ? "border-red-400 bg-red-50/70"
            : "border-blue-400 bg-blue-50/60"
      )}
    >
      <div>
        <p className="text-sm font-semibold">
          {connected
            ? "Configured Kafka Service Reachable"
            : failed
              ? "Configured Kafka Service Test Failed"
              : "Configured Kafka Service Test"}
        </p>
        <p className="text-muted-foreground text-xs">
          {connected
            ? "The dashboard's configured Kafka service responded successfully"
            : "This compatibility test does not send the current form values. A form-specific Kafka test requires a backend contract."}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={!canRunTest || status === "testing" || connected}
        onClick={onRunTest}
      >
        {status === "testing" ? "Testing..." : failed ? "Retry Service Test" : "Run Service Test"}
      </Button>
    </section>
  );
}

function KafkaOutputFormatStep({ config }: { config: Record<string, string> }) {
  return (
    <div className="space-y-4">
      <DestinationInput
        label="Key Converter"
        readOnly
        value={config["key.converter"] ?? ""}
        onChange={() => undefined}
        placeholder="org.apache.kafka.connect.json.JsonConverter"
        tooltip="Converter for Kafka message keys used by the destination connector."
      />
      <DestinationInput
        label="Value Converter"
        readOnly
        value={config["value.converter"] ?? ""}
        onChange={() => undefined}
        placeholder="org.apache.kafka.connect.json.JsonConverter"
        tooltip="Converter for Kafka message values used by the destination connector."
      />
    </div>
  );
}

function ClickHouseConnectionStep({
  config,
  onChange,
  onUploadSslFile,
  isSslFileUploading = false,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onUploadSslFile?: SslFileUploadHandler;
  isSslFileUploading?: boolean;
}) {
  return (
    <div className="space-y-4">
      <DestinationInput
        label="Database Host"
        value={config.hostname ?? ""}
        onChange={(value) => onChange("hostname", value)}
        placeholder="<DESTINATION_DB_HOST>"
        tooltip="Host or IP address of the destination database that can be reached by Kafka Connect."
      />
      <DestinationInput
        label="Database Port"
        type="number"
        value={config.port ?? ""}
        onChange={(value) => onChange("port", value)}
        placeholder="8123"
        tooltip="Destination database port based on the selected database engine."
      />
      <DestinationInput
        label="Database Name"
        value={config.database ?? ""}
        onChange={(value) => onChange("database", value)}
        placeholder="clickhouse_cdc"
        tooltip="Database or service name where replicated data will be written."
      />
      <DestinationInput
        label="Database Username"
        value={config.username ?? ""}
        onChange={(value) => onChange("username", value)}
        placeholder="sink_user"
        tooltip="Username used by the connector to write data to the destination database."
      />
      <DestinationInput
        label="Database Password"
        type="password"
        value={config.password ?? ""}
        onChange={(value) => onChange("password", value)}
        placeholder="<SINK_PASSWORD>"
        tooltip="Password for the destination database user."
      />
      <SslConnectionFields
        config={config}
        onChange={onChange}
        target="CLICKHOUSE"
        onUploadSslFile={onUploadSslFile}
        isSslFileUploading={isSslFileUploading}
        databaseLabel="ClickHouse"
        rootCertificatePlaceholder="/data/ssl/db/clickhouse-ssl/ca.crt"
        clientCertificatePlaceholder="/data/ssl/db/clickhouse-ssl/client.crt"
        clientKeyPlaceholder="/data/ssl/db/clickhouse-ssl/client-key.pem"
      />
      <ExtraFields>
        <DestinationField
          label="Quote Identifiers"
          optional
          tooltip="If enabled, table and column names are quoted so uppercase/lowercase is preserved."
        >
          <SelectDropdown
            value={config["quote.identifiers"] ?? "false"}
            onChange={(value) => onChange("quote.identifiers", value)}
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DestinationField>
      </ExtraFields>
    </div>
  );
}

function SslConnectionFields({
  config,
  onChange,
  target,
  onUploadSslFile,
  isSslFileUploading = false,
  databaseLabel,
  rootCertificatePlaceholder,
  clientCertificatePlaceholder,
  clientKeyPlaceholder,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  target: "CLICKHOUSE" | "POSTGRESQL";
  onUploadSslFile?: SslFileUploadHandler;
  isSslFileUploading?: boolean;
  databaseLabel: string;
  rootCertificatePlaceholder: string;
  clientCertificatePlaceholder: string;
  clientKeyPlaceholder: string;
}) {
  const sslEnabled = config.ssl === "true";
  const isPostgres = databaseLabel === "PostgreSQL";
  const sslModeOptions = isPostgres
    ? [
        { value: "disable", label: "disable" },
        { value: "allow", label: "allow" },
        { value: "prefer", label: "prefer" },
        { value: "require", label: "require" },
        { value: "verify-ca", label: "verify-ca" },
        { value: "verify-full", label: "verify-full" },
      ]
    : [
        { value: "STRICT", label: "Strict" },
        { value: "NONE", label: "None" },
      ];

  return (
    <>
      <DestinationField
        label="Use SSL"
        optional
        tooltip={`Enable SSL for the ${databaseLabel} destination connection. Certificate paths are read from the Kafka Connect server.`}
      >
        <button
          type="button"
          role="switch"
          aria-label="Use SSL"
          aria-checked={sslEnabled}
          onClick={() => onChange("ssl", sslEnabled ? "false" : "true")}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors",
            sslEnabled
              ? "border-red-400 bg-red-50/70"
              : "border-border bg-muted/20 hover:bg-muted/40"
          )}
        >
          <span className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors",
                sslEnabled ? "bg-red-500" : "bg-muted-foreground/40"
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                  sslEnabled ? "translate-x-5" : "translate-x-0"
                )}
              />
            </span>
            <span className="text-sm font-medium">
              {sslEnabled ? "SSL enabled" : "SSL disabled"}
            </span>
          </span>
          <span className="text-muted-foreground text-xs">{sslEnabled ? "On" : "Off"}</span>
        </button>
      </DestinationField>
      {sslEnabled && (
        <div className="border-border/80 bg-muted/10 space-y-4 rounded-lg border border-dashed p-4">
          <div>
            <p className="text-foreground text-sm font-semibold">SSL Certificates</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Each certificate or key is optional. Upload only the files required by your database.
            </p>
          </div>
          <DestinationField
            label="SSL Mode"
            optional
            tooltip={`Controls how strictly ${databaseLabel} validates the SSL connection.`}
          >
            <SelectDropdown
              value={config.sslMode ?? (isPostgres ? "prefer" : "STRICT")}
              onChange={(value) => onChange("sslMode", value)}
              options={sslModeOptions}
            />
          </DestinationField>
          <SslFileUploadField
            field="sslRootCert"
            target={target}
            label="Upload SSL Root Certificate"
            path={config.sslRootCert ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DestinationInput
            label="SSL Root Certificate"
            optional
            readOnly
            value={config.sslRootCert ?? ""}
            onChange={() => undefined}
            placeholder={rootCertificatePlaceholder}
            tooltip={`Path to the ${databaseLabel} CA/root certificate on the Kafka Connect server.`}
          />
          <SslFileUploadField
            field="sslCert"
            target={target}
            label="Upload SSL Client Certificate"
            path={config.sslCert ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DestinationInput
            label="SSL Client Certificate"
            optional
            readOnly
            value={config.sslCert ?? ""}
            onChange={() => undefined}
            placeholder={clientCertificatePlaceholder}
            tooltip={`Path to the ${databaseLabel} client certificate on the Kafka Connect server.`}
          />
          <SslFileUploadField
            field="sslKey"
            target={target}
            label="Upload SSL Client Key"
            path={config.sslKey ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DestinationInput
            label="SSL Client Key"
            optional
            readOnly
            value={config.sslKey ?? ""}
            onChange={() => undefined}
            placeholder={clientKeyPlaceholder}
            tooltip={`Path to the ${databaseLabel} client private key on the Kafka Connect server.`}
          />
        </div>
      )}
    </>
  );
}

function ClickHouseWriteStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="space-y-4">
      <DestinationInput
        label="Target Table Name"
        value={config["clickhouse.target.table"] ?? ""}
        onChange={(value) => onChange("clickhouse.target.table", value)}
        placeholder="orders_sink"
        tooltip="Destination table that will receive CDC data from the selected source topic."
      />
    </div>
  );
}

function DatabaseConnectionStep({
  config,
  onChange,
  databaseType,
  onUploadSslFile,
  isSslFileUploading = false,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  databaseType: "POSTGRESQL" | "MYSQL" | "MARIADB" | "SQLSERVER" | "ORACLEDB";
  onUploadSslFile?: SslFileUploadHandler;
  isSslFileUploading?: boolean;
}) {
  const isPostgres = databaseType === "POSTGRESQL";
  const isSqlServer = databaseType === "SQLSERVER";
  const isOracle = databaseType === "ORACLEDB";
  const showTooltips =
    isPostgres || databaseType === "MYSQL" || databaseType === "MARIADB" || isSqlServer || isOracle;
  const databasePlaceholder =
    databaseType === "MYSQL"
      ? "cdc_sink"
      : databaseType === "MARIADB"
        ? "mariadb_sink"
        : databaseType === "SQLSERVER"
          ? "TargetDB"
          : "XEPDB1";

  return (
    <div className="space-y-4">
      <DestinationInput
        label="Database Host"
        value={config["database.host"] ?? ""}
        onChange={(value) => onChange("database.host", value)}
        placeholder="<DESTINATION_DB_HOST>"
        tooltip={
          showTooltips
            ? "Host or IP address of the destination database that can be reached by Kafka Connect."
            : undefined
        }
      />
      <DestinationInput
        label="Database Port"
        type="number"
        value={config["database.port"] ?? ""}
        onChange={(value) => onChange("database.port", value)}
        placeholder={isPostgres ? "5432" : isSqlServer ? "1433" : isOracle ? "1521" : "3306"}
        tooltip={
          showTooltips
            ? "Destination database port based on the selected database engine."
            : undefined
        }
      />
      <DestinationInput
        label={isOracle ? "Service Name" : "Database Name"}
        value={config["database.name"] ?? ""}
        onChange={(value) => onChange("database.name", value)}
        placeholder={isPostgres ? "postgres" : databasePlaceholder}
        tooltip={
          showTooltips
            ? "Database or service name where replicated data will be written."
            : undefined
        }
      />
      <DestinationInput
        label="Database Username"
        value={config["connection.username"] ?? ""}
        onChange={(value) => onChange("connection.username", value)}
        placeholder="sink_user"
        tooltip={
          showTooltips
            ? "Username used by the connector to write data to the destination database."
            : undefined
        }
      />
      <DestinationInput
        label="Database Password"
        type="password"
        value={config["connection.password"] ?? ""}
        onChange={(value) => onChange("connection.password", value)}
        placeholder="<SINK_PASSWORD>"
        tooltip={showTooltips ? "Password for the destination database user." : undefined}
      />
      {(isPostgres || isSqlServer || isOracle) && (
        <DestinationInput
          label="Schema"
          optional={!isSqlServer}
          value={config["database.schema"] ?? ""}
          onChange={(value) => onChange("database.schema", value)}
          placeholder={isPostgres ? "public" : isSqlServer ? "dbo" : "ORACLE_SINK"}
          tooltip={showTooltips ? "Schema or owner where the destination table exists." : undefined}
        />
      )}
      {isPostgres && (
        <SslConnectionFields
          config={config}
          onChange={onChange}
          target="POSTGRESQL"
          onUploadSslFile={onUploadSslFile}
          isSslFileUploading={isSslFileUploading}
          databaseLabel="PostgreSQL"
          rootCertificatePlaceholder="/data/ssl/db/postgresql-ssl/ca.crt"
          clientCertificatePlaceholder="/data/ssl/db/postgresql-ssl/client.crt"
          clientKeyPlaceholder="/data/ssl/db/postgresql-ssl/client-key.pem"
        />
      )}
      <ExtraFields>
        <DestinationField
          label="Quote Identifiers"
          optional
          tooltip={
            showTooltips
              ? "If enabled, table and column names are quoted so uppercase/lowercase is preserved."
              : undefined
          }
        >
          <SelectDropdown
            value={config["quote.identifiers"] ?? ""}
            onChange={(value) => onChange("quote.identifiers", value)}
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DestinationField>
        {isSqlServer && (
          <DestinationField
            label="Encrypt Connection"
            optional
            tooltip="Controls whether SQL Server connection encryption is enabled."
          >
            <SelectDropdown
              value={config["database.encrypt"] ?? ""}
              onChange={(value) => onChange("database.encrypt", value)}
              options={[
                { value: "false", label: "False" },
                { value: "true", label: "True" },
              ]}
            />
          </DestinationField>
        )}
        {isSqlServer && (
          <DestinationField
            label="Trust Server Certificate"
            optional
            tooltip="Controls whether the SQL Server certificate is trusted without full validation."
          >
            <SelectDropdown
              value={config["database.trust.server.certificate"] ?? ""}
              onChange={(value) => onChange("database.trust.server.certificate", value)}
              options={[
                { value: "true", label: "True" },
                { value: "false", label: "False" },
              ]}
            />
          </DestinationField>
        )}
      </ExtraFields>
    </div>
  );
}

function PostgreSqlWriteStep({
  config,
  onChange,
  showTooltips,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  showTooltips?: boolean;
}) {
  return (
    <div className="space-y-4">
      <DestinationInput
        label="Target Table Name"
        value={config["table.name.format"] ?? ""}
        onChange={(value) => onChange("table.name.format", value)}
        placeholder="orders_sink"
        tooltip={
          showTooltips
            ? "Destination table that will receive CDC data from the selected source topic."
            : undefined
        }
      />
      <DestinationInput
        label="Primary Key Fields"
        optional
        value={config["primary.key.fields"] ?? ""}
        onChange={(value) => onChange("primary.key.fields", value)}
        placeholder="id"
        tooltip={
          showTooltips
            ? "Primary key columns used to decide which destination row should be inserted, updated, or deleted."
            : undefined
        }
      />
      <DestinationField
        label="Primary Key Mode"
        optional
        tooltip={
          showTooltips
            ? "Defines where the connector reads the primary key from. For Debezium CDC, record_key is usually used."
            : undefined
        }
      >
        <SelectDropdown
          value={config["primary.key.mode"] ?? ""}
          onChange={(value) => onChange("primary.key.mode", value)}
          options={[
            { value: "record_key", label: "Record Key" },
            { value: "record_value", label: "Record Value" },
            { value: "kafka", label: "Kafka" },
          ]}
        />
      </DestinationField>
      <DestinationField
        label="Insert Mode"
        required
        tooltip={
          showTooltips
            ? "Defines how records are written to the destination table. Upsert inserts new rows and updates existing rows based on the primary key."
            : undefined
        }
      >
        <SelectDropdown
          value={config["insert.mode"] ?? ""}
          onChange={(value) => onChange("insert.mode", value)}
          options={[
            { value: "insert", label: "Insert" },
            { value: "upsert", label: "Upsert" },
            { value: "update", label: "Update" },
          ]}
        />
      </DestinationField>
      <DestinationField
        label="Schema Evolution"
        optional
        tooltip={
          showTooltips
            ? "Controls whether the connector may adjust the destination table structure when source columns change."
            : undefined
        }
      >
        <SelectDropdown
          value={config["schema.evolution"] ?? ""}
          onChange={(value) => onChange("schema.evolution", value)}
          options={[
            { value: "basic", label: "Basic" },
            { value: "none", label: "None" },
          ]}
        />
      </DestinationField>
      <ExtraFields>
        <DestinationField
          label="Delete Enabled"
          optional
          tooltip={
            showTooltips
              ? "Controls whether delete operations from the source are also applied to the destination database."
              : undefined
          }
        >
          <SelectDropdown
            value={config["delete.enabled"] ?? ""}
            onChange={(value) => onChange("delete.enabled", value)}
            options={[
              { value: "true", label: "True" },
              { value: "false", label: "False" },
            ]}
          />
        </DestinationField>
        <DestinationInput
          label="Batch Size"
          type="number"
          optional
          value={config["batch.size"] ?? ""}
          onChange={(value) => onChange("batch.size", value)}
          placeholder="3000"
          tooltip={
            showTooltips
              ? "Number of records processed in one write batch to the destination database."
              : undefined
          }
        />
        <DestinationInput
          label="DB Destination Transform Mode"
          optional
          readOnly
          value={config["db.transform.mode"] ?? ""}
          onChange={() => undefined}
          placeholder="Normal Debezium"
          tooltip={
            showTooltips
              ? "Transform mode for database destination. Flat JSON/unwrap is not used for DB destinations."
              : undefined
          }
        />
        <DestinationField
          label="Delete Tombstone Handling"
          optional
          tooltip={
            showTooltips
              ? "Controls how the connector handles tombstone/null messages from Kafka, if any."
              : undefined
          }
        >
          <SelectDropdown
            value={config["delete.tombstone.handling.mode"] ?? ""}
            onChange={(value) => onChange("delete.tombstone.handling.mode", value)}
            placeholder="Default system setting"
            options={[
              { value: "rewrite", label: "Rewrite" },
              { value: "drop", label: "Drop" },
              { value: "none", label: "None" },
            ]}
          />
        </DestinationField>
      </ExtraFields>
    </div>
  );
}

function InheritedSourceStep({
  config,
  onChange,
  sourceTables,
  sourceTopics,
  isLoading,
  isEditMode,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  sourceTables: readonly string[];
  sourceTopics: readonly string[];
  isLoading: boolean;
  isEditMode: boolean;
}) {
  return (
    <div className="space-y-4">
      <DestinationInput
        label="Source Connector Name"
        readOnly
        value={config["source.connector.name"] ?? ""}
        onChange={() => undefined}
        placeholder="Selected in Step 1"
        tooltip="Source connector name selected in Step 1. This field is read-only."
      />
      <DestinationInput
        label="Source Table / Collection"
        readOnly
        value={sourceTables[0] ?? ""}
        onChange={() => undefined}
        placeholder={isLoading ? "Loading source details..." : "No source table found"}
        tooltip="Source table or collection where the CDC data originates."
      />
      <DestinationField
        label="Source Topic"
        required
        tooltip="Kafka topic produced by the source connector and consumed by this destination connector."
      >
        <SelectDropdown
          value={config.topics ?? ""}
          onChange={(value) => onChange("topics", value)}
          placeholder={isLoading ? "Loading source details..." : "Select source topic"}
          options={sourceTopics.map((topic) => ({ value: topic, label: topic }))}
          triggerProps={{ disabled: isEditMode }}
        />
      </DestinationField>
    </div>
  );
}

function DestinationDraftPreview({
  databaseType,
  config,
}: {
  databaseType: DestinationDatabaseType | "";
  config: Record<string, string>;
}) {
  const entries = Object.entries(config);
  const profile = databaseType ? DATABASE_PROFILES[databaseType] : undefined;

  return (
    <div className="divide-border max-h-[62vh] divide-y overflow-y-auto py-2">
      <section className="space-y-3 py-5 first:pt-2">
        <h3 className="text-foreground text-sm font-semibold">Destination Configuration</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <PreviewItem label="Database Type" value={profile?.label ?? "-"} />
          {entries.map(([key, value]) => (
            <PreviewItem
              key={key}
              label={key}
              value={isSensitiveDestinationKey(key) && value ? "••••••••••••" : value}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function isSensitiveDestinationKey(key: string) {
  const normalizedKey = key.toLowerCase();
  return normalizedKey.includes("password") || normalizedKey.includes("jaas.config");
}

function PreviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-foreground truncate pt-1 text-sm font-medium">{value || "-"}</p>
    </div>
  );
}

function DestinationConnectionTest({
  status,
  canRunTest,
  onRunTest,
}: {
  status: "idle" | "testing" | "connected" | "failed";
  canRunTest: boolean;
  onRunTest: () => void;
}) {
  const connected = status === "connected";
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-lg border px-4 py-3",
        connected
          ? "border-teal-400 bg-teal-50/70"
          : status === "failed"
            ? "border-red-400 bg-red-50/70"
            : "border-blue-400 bg-blue-50/60"
      )}
    >
      <div>
        <p className="text-sm font-semibold">
          {connected
            ? "Database Connected"
            : status === "failed"
              ? "Database Connection Failed"
              : "Database Connection Test"}
        </p>
        <p className="text-muted-foreground text-xs">
          {connected
            ? "Connection is active and responding normally"
            : "Run a connection test before continuing"}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={!canRunTest || status === "testing" || connected}
        onClick={onRunTest}
      >
        {status === "testing" ? "Testing..." : "Run Test"}
      </Button>
    </div>
  );
}

function ExtraFields({
  children,
  label = "Additional fields",
}: {
  children: React.ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-lg border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left text-sm font-medium"
        onClick={() => setOpen(!open)}
      >
        {label} {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && <div className="mt-4 space-y-4 border-t pt-4">{children}</div>}
    </section>
  );
}

function DestinationInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  optional,
  readOnly,
  tooltip,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "text" | "number" | "password";
  min?: number;
  optional?: boolean;
  readOnly?: boolean;
  tooltip?: string;
}) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <DestinationField label={label} required={!optional} optional={optional} tooltip={tooltip}>
      <div className="relative">
        <Input
          type={isPassword && showPassword ? "text" : type}
          min={min}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          className={cn(
            isPassword && "pr-10",
            readOnly && "bg-muted/50 text-muted-foreground cursor-not-allowed"
          )}
        />
        {isPassword && (
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
            onClick={() => setShowPassword((isVisible) => !isVisible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </DestinationField>
  );
}

function DestinationField({
  label,
  required,
  optional,
  tooltip,
  children,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  tooltip?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
        {optional && <span className="text-muted-foreground ml-1 text-xs">(Optional)</span>}
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground inline-flex"
                  aria-label={`More information about ${label}`}
                >
                  <Info className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-general-background">{tooltip}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </span>
      {children}
    </label>
  );
}

function DestinationStepper({
  steps,
  currentStep,
  tooltips,
  completedSteps,
  onStepChange,
}: {
  steps: DestinationStep[];
  currentStep: number;
  tooltips: Partial<Record<DestinationStepKey, string>>;
  completedSteps: boolean[];
  onStepChange: (step: number) => void;
}) {
  const lineStart = `${50 / steps.length}%`;
  const lineWidth = `${100 - 100 / steps.length}%`;
  const progressWidth = `${
    ((currentStep - 1) / Math.max(steps.length - 1, 1)) * (100 - 100 / steps.length)
  }%`;

  return (
    <div className="relative mt-2 mb-6 flex shrink-0 items-start overflow-visible py-2">
      <div
        className="bg-muted absolute top-5 h-0.5"
        style={{ left: lineStart, width: lineWidth }}
      />
      <div
        className="absolute top-5 h-0.5 bg-red-500 transition-all duration-300"
        style={{ left: lineStart, width: progressWidth }}
      />
      {steps.map((item, index) => {
        const number = index + 1;
        const completed = completedSteps[index] && completedSteps.slice(0, index).every(Boolean);
        const tooltip = tooltips[item.key];
        const content = (
          <button
            type="button"
            disabled={!completed}
            onClick={() => onStepChange(number)}
            className="flex w-full min-w-0 cursor-pointer flex-col items-center gap-2 rounded-md text-center transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:opacity-100"
            aria-current={number === currentStep ? "step" : undefined}
          >
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full transition-colors",
                completed
                  ? "bg-background border-2 border-red-500 text-red-500"
                  : number === currentStep
                    ? "bg-background border-2 border-red-500"
                    : "bg-muted"
              )}
            >
              {completed && <Check className="h-3.5 w-3.5" />}
            </span>
            <span
              className={cn(
                "text-[10px] leading-[1.15] whitespace-pre-wrap",
                number === currentStep
                  ? "text-foreground font-semibold"
                  : "text-muted-foreground/60"
              )}
            >
              {item.label}
            </span>
          </button>
        );

        return (
          <div
            key={item.key}
            className="relative z-10 flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
          >
            {tooltip ? (
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>{content}</TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="bg-general-background max-w-3xl text-sm leading-relaxed"
                  >
                    {tooltip}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              content
            )}
          </div>
        );
      })}
    </div>
  );
}
