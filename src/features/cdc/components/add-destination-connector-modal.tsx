import { Button, Input, Label } from "@/components";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import SelectDropdown from "@/components/composite/select-dropdown";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Check,
  CircleCheck,
  Eye,
  EyeOff,
  Info,
  Link2,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Wifi,
} from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { useAddDestinationConnectorModal } from "../cdc.hooks";
import { getCdcCreationErrorDetails } from "../cdc-error";
import type {
  AddDestinationConnectorModalProps,
  DestinationFormState,
  DestinationType,
  TDatabaseConnectionStatus,
} from "../cdc.types";
import OptionsIcon from "./option-icon";
import { ResetFormPopover } from "./reset-form-popover";

export function AddDestinationConnectorModal({
  open,
  onOpenChange,
}: AddDestinationConnectorModalProps) {
  const {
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
    primaryButtonLabel,
  } = useAddDestinationConnectorModal({ open, onOpenChange }, showCdcCreationError);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className={cn(
            "max-h-[92vh] overflow-y-auto",
            confirmationOpen ? "sm:max-w-[560px]" : "sm:max-w-[700px]"
          )}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          {confirmationOpen ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">Ready to Create?</DialogTitle>
              </DialogHeader>
              <p className="text-muted-foreground text-base">
                This action will create a new configuration based on the information you&apos;ve
                provided.
              </p>
              <DialogFooter className="mt-6">
                <Button variant="outline" onClick={() => setConfirmationOpen(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-general-primary text-primary-foreground"
                  disabled={sinkConnectorMutation.isPending || kafkaConnectorMutation.isPending}
                  onClick={() => void handleCreateNow()}
                >
                  {sinkConnectorMutation.isPending || kafkaConnectorMutation.isPending
                    ? "Creating..."
                    : "Yes, Create Now"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{showPreview ? "Preview" : "Create New Destination"}</DialogTitle>
              </DialogHeader>

              {showPreview ? (
                <>
                  {form.destinationType === "database" ? (
                    <DatabaseDestinationPreview form={form} />
                  ) : (
                    <KafkaDestinationPreview form={form} />
                  )}
                  <DialogFooter className="mt-4 flex w-full justify-between sm:justify-between">
                    <Button variant="outline" onClick={() => setShowPreview(false)}>
                      Back
                    </Button>
                    <Button
                      className="bg-general-primary text-primary-foreground ml-auto min-w-24"
                      onClick={() => setConfirmationOpen(true)}
                    >
                      Create Now
                    </Button>
                  </DialogFooter>
                </>
              ) : (
                <>
                  <DestinationStepper steps={steps} currentStep={step} />

                  <div className="grid min-h-[160px] gap-4 py-4">
                    {step === 1 ? (
                      form.destinationType !== "kafka" ? (
                        <DatabaseIdentityStep
                          form={form}
                          updateField={updateField}
                          onDestinationTypeChange={handleDestinationTypeChange}
                          onSourceNameChange={handleSourceNameChange}
                          sourceOptions={sourceOptions}
                        />
                      ) : (
                        <KafkaSourceContextStep
                          form={form}
                          updateField={updateField}
                          onDestinationTypeChange={handleDestinationTypeChange}
                          onSourceNameChange={handleSourceNameChange}
                          sourceOptions={sourceOptions}
                        />
                      )
                    ) : step === 2 && form.destinationType === "kafka" ? (
                      <KafkaConnectionStep
                        form={form}
                        updateField={updateField}
                        status={kafkaConnectionStatus}
                        onStatusChange={setKafkaConnectionStatus}
                        canRunTest={kafkaConnectionFieldsFilled}
                      />
                    ) : step === 2 && form.destinationType === "database" ? (
                      <DatabaseConnectionStep
                        form={form}
                        updateField={updateField}
                        status={databaseConnectionStatus}
                        onStatusChange={setDatabaseConnectionStatus}
                        onRunTest={handleRunDatabaseConnectionTest}
                        canRunTest={databaseConnectionFieldsFilled}
                      />
                    ) : step === 3 && form.destinationType === "kafka" ? (
                      <KafkaOutputTransformStep form={form} updateField={updateField} />
                    ) : step === 3 && form.destinationType === "database" ? (
                      <DatabaseTargetTableStep form={form} updateField={updateField} />
                    ) : step === 4 && form.destinationType === "kafka" ? (
                      <KafkaDestinationSecurityStep form={form} updateField={updateField} />
                    ) : step === 4 && form.destinationType === "database" ? (
                      <DatabaseSourceInheritedStep
                        form={form}
                        updateField={updateField}
                        isLoadingSourceDetails={isLoadingSourceDetails}
                        sourceTableOptions={sourceTableOptions}
                        sourceTopicOptions={sourceTopicOptions}
                      />
                    ) : (
                      <div className="text-muted-foreground flex min-h-[160px] items-center justify-center rounded-md border border-dashed text-sm">
                        {steps[step - 1].replace("\n", " ")} form will be added next.
                      </div>
                    )}
                  </div>

                  <DialogFooter className="mt-4 flex w-full justify-between sm:justify-between">
                    {step > 1 && (
                      <Button variant="outline" onClick={handleBack}>
                        Back
                      </Button>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <ResetFormPopover onReset={resetForm} />
                      <Button
                        className="bg-general-primary text-primary-foreground min-w-24"
                        disabled={nextDisabled}
                        onClick={handleNext}
                      >
                        {primaryButtonLabel}
                      </Button>
                    </div>
                  </DialogFooter>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function showCdcCreationError(
  error: unknown,
  fallback: string,
  stepByConfigKey: Record<string, string>
) {
  const { title, issues } = getCdcCreationErrorDetails(error, fallback, stepByConfigKey);

  toast.error(title, {
    className: "!max-w-xl",
    duration: 12_000,
    description: (
      <ul className="pointer-events-auto touch-pan-y mt-2 max-h-44 list-disc space-y-1 overflow-y-auto pl-4 text-sm leading-5">
        {issues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
    ),
  });
}

function DestinationStepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  return (
    <div className="mt-2 mb-10 w-full py-4">
      <div className="relative flex w-full items-center justify-between">
        <div className="bg-muted absolute top-2.5 left-[10%] -z-10 h-[2px] w-[80%]" />

        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isActive = currentStep === stepNumber;
          const isPast = currentStep > stepNumber;
          const tooltip =
            label === "Connector\nIdentity"
              ? "In this step, select the source connector you created, then set the replication target as the database. The destination connector name must be unique for easy monitoring on the dashboard."
              : label === "Database\nConnection"
                ? "Enter the target database address that will receive the CDC data. Use a host and port accessible by the Kafka Connect server. After filling in the fields, click Test Connection to verify the basic connection."
                : label === "Target Table &\nWrite Behaviour"
                  ? "Specify the target table, primary key columns, and how the connector writes data. For CDC, upsert mode is usually safest since new data is inserted and old data updated based on the primary key."
                  : label === "Source / Kafka\nInherited"
                    ? "This section shows information from the selected source connector. Fields are read-only so users don't need to re-enter the topic, source table, or source connector name."
                    : label === "Source\nContext"
                      ? "Select the source connector, then check the topics and tables/collections that appear. This information will be used as the data source sent to the target Kafka."
                      : undefined;
          const stepMarker = (
            <div
              className={cn(
                "z-10 flex h-5 w-5 items-center justify-center rounded-full transition-colors",
                isActive
                  ? "bg-background border-2 border-red-500"
                  : isPast
                    ? "border-2 border-red-500"
                    : "bg-muted"
              )}
            >
              <Check className={cn("", isPast ? "font-bold text-red-500" : "hidden")} size={11} />
            </div>
          );

          return (
            <div key={label} className="relative flex flex-1 flex-col items-center">
              {tooltip ? (
                <TooltipBubble content={tooltip} placement="right">
                  {stepMarker}
                </TooltipBubble>
              ) : (
                stepMarker
              )}
              <div
                className={cn(
                  "absolute top-8 w-[120%] text-center text-xs leading-tight whitespace-pre-wrap",
                  isActive ? "text-foreground font-semibold" : "text-muted-foreground opacity-50"
                )}
              >
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DatabaseDestinationPreview({ form }: { form: DestinationFormState }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-6 py-2">
      <PreviewSection index={1} title="Connector Identity">
        <PreviewItem label="Source Name" value={form.sourceName} />
        <PreviewItem label="Destination Type" value="Database" />
        <PreviewItem label="Database Type" value={formatOptionLabel(form.databaseType)} />
        <PreviewItem label="Destination Connector Name" value={form.destinationConnectorName} />
      </PreviewSection>

      <PreviewSection index={2} title="Database Connection">
        <PreviewItem label="Database Host" value={form.destinationDatabaseHost} />
        <PreviewItem label="Database Port" value={form.destinationDatabasePort} />
        <PreviewItem label="Database Name" value={form.destinationDatabaseName} />
        <PreviewItem label="Username" value={form.destinationDatabaseUsername} />
        <PreviewItem
          label="Password"
          value={
            showPassword
              ? form.destinationDatabasePassword
              : form.destinationDatabasePassword
                ? "••••••••••••••••"
                : "-"
          }
          trailingIcon={
            form.destinationDatabasePassword ? (
              <button
                type="button"
                className="text-red-400 transition-colors hover:text-red-500"
                onClick={() => setShowPassword((isVisible) => !isVisible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            ) : null
          }
        />
        <PreviewItem label="Schema / Current Schema" value={form.destinationDatabaseSchema} />
        <PreviewItem label="Task Max" value={form.taskMax} />
      </PreviewSection>

      <PreviewSection index={3} title="Target Table & Write Behaviour">
        <PreviewItem label="Target Table Name" value={form.databaseTargetTableName} />
        <PreviewItem label="Primary Key Fields" value={form.databasePrimaryKeyFields} />
        <PreviewItem label="Insert Mode" value={formatOptionLabel(form.databaseInsertMode)} />
        <PreviewItem
          label="Schema Evolution"
          value={formatOptionLabel(form.databaseSchemaEvolution)}
        />
        <PreviewItem label="Quote Identifier" value="True" />
        <PreviewItem label="Delete Enabled" value={formatBoolean(form.databaseDeleteEnabled)} />
        <PreviewItem label="Batch Size" value={form.databaseBatchSize} />
        <PreviewItem
          label="DB Destination Transform Mode"
          value={form.databaseDestinationTransformMode}
        />
        <PreviewItem
          label="Delete Tombstone Handling"
          value={formatOptionLabel(form.databaseDeleteTombstoneHandling)}
        />
        <PreviewItem label="Key Converter" value={form.databaseKeyConverter} />
        <PreviewItem label="Converter" value={form.databaseConverter} />
      </PreviewSection>

      <PreviewSection index={4} title="Source / Kafka Inherited">
        <PreviewItem label="Source Connector Name" value={form.sourceConnectorName} />
        <PreviewItem label="Source Topic" value={form.sourceTopic} />
        <PreviewItem label="Source Table / Collection" value={form.sourceTableCollection} />
      </PreviewSection>
    </div>
  );
}

function KafkaDestinationPreview({ form }: { form: DestinationFormState }) {
  return (
    <div className="space-y-6 py-2">
      <PreviewSection index={1} title="Source Context">
        <PreviewItem label="Source Name" value={form.sourceName} />
        <PreviewItem label="Destination Type" value="Kafka" />
        <PreviewItem label="Source Connector Name" value={form.sourceConnectorName} />
        <PreviewItem label="Source DB Type" value={form.sourceDbType} />
        <PreviewItem label="Source Table / Collection" value={form.sourceTableCollection} />
        <PreviewItem label="Source Topic" value={form.sourceTopic} />
      </PreviewSection>

      <PreviewSection index={2} title="Target Kafka Destination">
        <PreviewItem label="Destination Target Name" value={form.kafkaDestinationTargetName} />
        <PreviewItem label="Connector Name" value={form.kafkaConnectorName} />
        <PreviewItem label="Kafka Connect Host" value={form.kafkaConnectHost} />
        <PreviewItem label="Kafka Connect Port" value={form.kafkaConnectPort} />
        <PreviewItem label="Target Cluster Alias" value={form.kafkaTargetClusterAlias} />
        <PreviewItem label="Target Cluster Bootstrap Servers" value={form.kafkaBootstrapServers} />
        <PreviewItem label="Task Max" value={form.kafkaTaskMax} />
        <PreviewItem
          label="Replication Policy Class"
          value={`org.apache.kafka.connect.mirror.${form.kafkaReplicationPolicyClass}`}
        />
        <PreviewItem
          label="Emit Heartbeats Enabled"
          value={formatBoolean(form.kafkaEmitHeartbeatsEnabled)}
        />
        <PreviewItem
          label="Refresh Topics Enabled"
          value={formatBoolean(form.kafkaRefreshTopicEnabled)}
        />
        <PreviewItem
          label="Refresh Topics Interval Seconds"
          value={form.kafkaRefreshTopicsInterval}
        />
        <PreviewItem
          label="Sync Topic Config Enabled"
          value={formatBoolean(form.kafkaSyncTopicConfigsEnabled)}
        />
        <PreviewItem
          label="Sync Topic ACLs Enabled"
          value={formatBoolean(form.kafkaSyncTopicAclsEnabled)}
        />
        <PreviewItem label="Error Log Enable" value={formatBoolean(form.kafkaErrorLogEnable)} />
        <PreviewItem label="Errors Tolerance" value={formatOptionLabel(form.kafkaErrorTolerance)} />
        <PreviewItem label="Raw Advanced Config" value={form.kafkaRawAdvancedConfig} />
      </PreviewSection>

      <PreviewSection index={3} title="Output Format & Transform">
        <PreviewItem label="Output Format" value={formatOptionLabel(form.kafkaOutputFormat)} />
        <PreviewItem label="Key Converter" value={form.kafkaKeyConverter} />
        <PreviewItem label="Value Converter" value={formatBoolean(form.kafkaValueConverter)} />
        <PreviewItem
          label="Value Converter Schema Enable"
          value={form.kafkaValueConverterSchemaEnable}
        />
      </PreviewSection>

      <PreviewSection index={4} title="Kafka Destination Security">
        <PreviewItem
          label="Target Kafka Security Mode"
          value={formatOptionLabel(form.kafkaSecurityMode)}
        />
        <PreviewItem
          label="Target SASL Mechanism"
          value={formatOptionLabel(form.kafkaSaslMechanism)}
        />
        <PreviewItem label="Target SASL Username" value={form.kafkaSaslUsername} />
        <PreviewItem
          label="Target SASL Password"
          value={form.kafkaSaslPassword ? "••••••••••••••••" : "-"}
        />
        <PreviewItem label="Target SASL JAAS Config" value={form.kafkaSaslJaasConfig} />
        <PreviewItem
          label="Target SSL Truststore Location"
          value={form.kafkaSslTruststoreLocation}
        />
        <PreviewItem
          label="Target SSL Truststore Type"
          value={formatOptionLabel(form.kafkaSslTruststoreType)}
        />
        <PreviewItem
          label="Use Client Certificate / mTLS (Optional)"
          value={formatBoolean(form.kafkaUseClientCertificate)}
        />
        <PreviewItem
          label="Target SSL Keystore Location (Optional)"
          value={form.kafkaSslKeystoreLocation}
        />
        <PreviewItem
          label="Target SSL Keystore Password"
          value={form.kafkaSslKeystorePassword ? "••••••••••••••••" : "-"}
        />
        <PreviewItem
          label="Target SSL Key Password"
          value={form.kafkaSslKeyPassword ? "••••••••••••••••" : "-"}
        />
        <PreviewItem
          label="SSL Endpoint Identification Algorithm"
          value={form.kafkaSslEndpointIdentificationAlgorithm}
        />
      </PreviewSection>
    </div>
  );
}

function PreviewSection({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b pb-5 last:border-b-0">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
          {index}
        </span>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

function PreviewItem({
  label,
  value,
  trailingIcon,
}: {
  label: string;
  value?: string;
  trailingIcon?: React.ReactNode;
}) {
  return (
    <div className="grid gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="flex items-center gap-2 text-xs font-semibold break-all">
        {value || "-"}
        {trailingIcon}
      </span>
    </div>
  );
}

function formatBoolean(value: string) {
  return value === "true" ? "True" : value === "false" ? "False" : "-";
}

function formatOptionLabel(value: string) {
  if (!value) return "-";

  const labels: Record<string, string> = {
    POSTGRESQL: "PostgreSQL - Citus",
    MYSQL: "MySQL",
    MARIADB: "MariaDB",
    insert: "Insert",
    upsert: "Upsert",
    update: "Update",
    none: "None",
    basic: "Basic",
    auto: "Auto",
    drop: "Drop",
    rewrite: "Rewrite",
    tombstone: "Tombstone",
    json: "JSON",
    avro: "Avro",
    protobuf: "Protobuf",
    string: "String",
    sasl_ssl: "SASL_SSL",
    sasl_plaintext: "SASL_PLAINTEXT",
    plaintext: "PLAINTEXT",
    ssl: "SSL",
    plain: "Plain",
    all: "All",
  };

  return labels[value] ?? value;
}


function DatabaseIdentityStep({
  form,
  updateField,
  onDestinationTypeChange,
  onSourceNameChange,
  sourceOptions,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
  onDestinationTypeChange: (value: DestinationType) => void;
  onSourceNameChange: (value: string) => void;
  sourceOptions: { value: string; label: string }[];
}) {
  return (
    <div className="animate-in fade-in slide-in-from-left-4 space-y-4 duration-300">
      <FormField
        label="Choose Source Name"
        required
        tooltip="Select a previously created source connector. The destination connector will use the topic and source information from this selection."
      >
        <SelectDropdown
          value={form.sourceName}
          onChange={onSourceNameChange}
          placeholder="Choose source name"
          options={sourceOptions}
        />
      </FormField>

      <DestinationTypeRadio
        value={form.destinationType}
        onChange={onDestinationTypeChange}
        tooltip="Choose the type of data replication destination, either to a database or to Kafka."
      />

      <FormField
        label="Database Type"
        required
        tooltip="Select the type of target database that will receive the CDC data."
      >
        <SelectDropdown
          value={form.databaseType}
          onChange={(value) => updateField("databaseType", value)}
          placeholder="Choose database type"
          options={[
            {
              value: "POSTGRESQL",
              label: "PostgreSQL-Citus",
              icon: <OptionsIcon value="PG" color="#172554" />,
            },
            {
              value: "MYSQL",
              label: "MySQL",
              icon: <OptionsIcon value="MS" color="#0D9488" />,
            },
            {
              value: "MARIADB",
              label: "MariaDB",
              icon: <OptionsIcon value="MA" color="#2563EB" />,
            },
          ]}
        />
      </FormField>

      <FormField
        label="Destination Connector Name"
        required
        tooltip="A unique name for the destination connector. This name is used for monitoring, restarting, pausing, resuming, or deleting the connector."
      >
        <Input
          value={form.destinationConnectorName}
          onChange={(event) => updateField("destinationConnectorName", event.target.value)}
          placeholder="e.g postgres-destination-orders"
        />
      </FormField>

      <div className="rounded-lg border p-4">
        <div className="mb-4 flex items-center justify-between border-b pb-4">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
            Additional Requirement
          </span>
          <Minus className="text-muted-foreground h-4 w-4" />
        </div>

        <FormField
          label="Task Max"
          optional
          tooltip="Maximum number of tasks used by this destination connector. Increase this only when the connector workload needs more parallelism."
        >
          <Input
            type="number"
            value={form.taskMax}
            onChange={(event) => updateField("taskMax", event.target.value)}
            placeholder="e.g 1"
            min={1}
          />
        </FormField>
      </div>
    </div>
  );
}

function KafkaSourceContextStep({
  form,
  updateField,
  onDestinationTypeChange,
  onSourceNameChange,
  sourceOptions,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
  onDestinationTypeChange: (value: DestinationType) => void;
  onSourceNameChange: (value: string) => void;
  sourceOptions: { value: string; label: string }[];
}) {
  return (
    <div className="animate-in fade-in slide-in-from-left-4 space-y-4 duration-300">
      <FormField label="Choose Source Name" required>
        <SelectDropdown
          value={form.sourceName}
          onChange={onSourceNameChange}
          placeholder="Choose source name"
          options={sourceOptions}
        />
      </FormField>

      <DestinationTypeRadio value={form.destinationType} onChange={onDestinationTypeChange} />

      <FormField label="Source Connector Name" required>
        <Input value={form.sourceConnectorName} readOnly className="bg-zinc-50" />
      </FormField>

      <FormField label="Source DB Type" required>
        <Input value={form.sourceDbType} readOnly className="bg-zinc-50" />
      </FormField>

      <FormField label="Source Table / Collection" required>
        <Input value={form.sourceTableCollection} readOnly className="bg-zinc-50" />
      </FormField>

      <FormField label="Source Topic" required>
        <SelectDropdown
          value={form.sourceTopic}
          onChange={(value) => updateField("sourceTopic", value)}
          placeholder="e.g mysql.inventory.employees"
          options={[
            { value: "mysql.inventory.employees", label: "mysql.inventory.employees" },
            { value: "mysql.inventory.orders", label: "mysql.inventory.orders" },
          ]}
        />
      </FormField>
    </div>
  );
}

function DatabaseConnectionStep({
  form,
  updateField,
  status,
  onStatusChange,
  onRunTest,
  canRunTest,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
  status: TDatabaseConnectionStatus;
  onStatusChange: (status: TDatabaseConnectionStatus) => void;
  onRunTest: () => void;
  canRunTest: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const updateConnectionField = <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => {
    updateField(field, value);

    if (status !== "idle") {
      onStatusChange("idle");
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <DatabaseConnectionStatusBanner
        status={status}
        onRunTest={onRunTest}
        canRunTest={canRunTest}
      />

      <FormField
        label="Database Host"
        required
        tooltip="The host address or IP of the target database accessible by the CDC/Kafka Connect server."
      >
        <Input
          value={form.destinationDatabaseHost}
          onChange={(event) => updateConnectionField("destinationDatabaseHost", event.target.value)}
          placeholder="Destination-DB-Host"
        />
      </FormField>

      <FormField
        label="Database Port"
        required
        tooltip="The target database port according to the database engine used, such as 5432, 3306, 1433, or 1521."
      >
        <Input
          type="number"
          value={form.destinationDatabasePort}
          onChange={(event) => updateConnectionField("destinationDatabasePort", event.target.value)}
          placeholder="5432"
          min={1}
        />
      </FormField>

      <FormField
        label="Database Name"
        required
        tooltip="The name of the target database or service where the replicated data will be written."
      >
        <Input
          value={form.destinationDatabaseName}
          onChange={(event) => updateConnectionField("destinationDatabaseName", event.target.value)}
          placeholder="postgres"
        />
      </FormField>

      <FormField
        label="Username"
        required
        tooltip="The target database username used by the connector to write data to the target table. It is recommended to use a dedicated sink user."
      >
        <Input
          value={form.destinationDatabaseUsername}
          onChange={(event) =>
            updateConnectionField("destinationDatabaseUsername", event.target.value)
          }
          placeholder="destination_user"
        />
      </FormField>

      <FormField
        label="Password"
        required
        tooltip="The password for the target database username used by the connector to write data to the database."
      >
        <div className="relative">
          <Input
            type={showPassword ? "text" : "password"}
            value={form.destinationDatabasePassword}
            onChange={(event) =>
              updateConnectionField("destinationDatabasePassword", event.target.value)
            }
            placeholder="Input password"
            className="pr-10"
          />
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
            onClick={() => setShowPassword((isVisible) => !isVisible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </FormField>

      <FormField
        label="Schema"
        required
        tooltip="The name of the target schema or owner if the database supports schemas. If not required, use the default value according to the database."
      >
        <Input
          value={form.destinationDatabaseSchema}
          onChange={(event) =>
            updateConnectionField("destinationDatabaseSchema", event.target.value)
          }
          placeholder="public / destination_schema"
        />
      </FormField>
    </div>
  );
}

function DatabaseConnectionStatusBanner({
  status,
  onRunTest,
  canRunTest,
}: {
  status: TDatabaseConnectionStatus;
  onRunTest: () => void;
  canRunTest: boolean;
}) {
  if (status === "failed") {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-400 bg-red-50/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="text-foreground text-sm font-semibold">Database Not Connected</p>
            <p className="text-muted-foreground text-xs">
              The database is unreachable. Please review the connection settings and try again
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 text-xs"
          disabled={!canRunTest}
          onClick={onRunTest}
        >
          <RotateCcw className="mr-2 h-3.5 w-3.5" />
          Retry Test
        </Button>
      </div>
    );
  }

  if (status === "connected") {
    return (
      <div className="flex items-center gap-4 rounded-lg border border-teal-400 bg-teal-50/70 px-4 py-4">
        <CircleCheck className="h-6 w-6 shrink-0 text-teal-500" />
        <div>
          <p className="text-foreground text-sm font-semibold">Database Connected</p>
          <p className="text-muted-foreground text-sm">
            The database connection is active and responding normally
          </p>
        </div>
      </div>
    );
  }

  const isTesting = status === "testing";

  return (
    <div className="flex items-center justify-between rounded-lg border border-blue-400 bg-blue-50/60 px-4 py-3">
      <div className="flex items-center gap-3">
        <Link2 className="h-5 w-5 shrink-0 text-blue-500" />
        <div>
          <p className="text-foreground text-sm font-semibold">Database Connection Test</p>
          <p className="text-muted-foreground text-xs">
            Run a connection test to ensure the database is reachable
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 text-xs"
        disabled={!canRunTest || isTesting}
        onClick={onRunTest}
      >
        {isTesting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {isTesting ? "Testing..." : "Run Test"}
      </Button>
    </div>
  );
}

function DatabaseTargetTableStep({
  form,
  updateField,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
}) {
  const [additionalRequirementOpen, setAdditionalRequirementOpen] = useState(true);

  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <FormField
        label="Target Table Name"
        required
        tooltip="The target table name that will receive CDC data from the source topic. Ensure the table matches the source data structure."
      >
        <Input
          value={form.databaseTargetTableName}
          onChange={(event) => updateField("databaseTargetTableName", event.target.value)}
          placeholder="e.g employees_destination"
        />
      </FormField>

      <FormField
        label="Primary Key Fields"
        required
        tooltip="The primary key column used by the connector to identify which rows to insert, update, or delete. The column name must match the key from the source topic."
      >
        <Input
          value={form.databasePrimaryKeyFields}
          onChange={(event) => updateField("databasePrimaryKeyFields", event.target.value)}
          placeholder="e.g id / employee_ID"
        />
      </FormField>

      <FormField
        label="Insert Mode"
        required
        tooltip="Specifies how data is written to the target table. Upsert adds new data if it doesn't exist or updates existing data if the primary key is present."
      >
        <SelectDropdown
          value={form.databaseInsertMode}
          onChange={(value) => updateField("databaseInsertMode", value)}
          placeholder="Choose insert mode"
          options={[
            { value: "insert", label: "Insert" },
            { value: "upsert", label: "Upsert" },
            { value: "update", label: "Update" },
          ]}
        />
      </FormField>

      <FormField
        label="Schema Evolution"
        required
        tooltip="Controls whether the connector can adjust the target table structure when source columns change. Use 'basic' for automatic simple schema updates, or 'none' to manage schema changes manually."
      >
        <SelectDropdown
          value={form.databaseSchemaEvolution}
          onChange={(value) => updateField("databaseSchemaEvolution", value)}
          placeholder="Choose schema evolution"
          options={[
            { value: "none", label: "None" },
            { value: "basic", label: "Basic" },
          ]}
        />
      </FormField>

      <div className="rounded-lg border p-4">
        <div className="mb-4 flex items-center justify-between border-b pb-4">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
            Additional Requirement
          </span>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground rounded-sm p-1 transition-colors"
            onClick={() => setAdditionalRequirementOpen((isOpen) => !isOpen)}
            aria-label={
              additionalRequirementOpen
                ? "Collapse additional requirement"
                : "Expand additional requirement"
            }
          >
            {additionalRequirementOpen ? (
              <Minus className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>

        {additionalRequirementOpen && (
          <div className="space-y-4">
            <FormField
              label="Primary Key Mode"
              optional
              tooltip="Specifies where the connector gets the primary key. For Debezium events, usually use record_key since the primary key comes from the Kafka message key."
            >
              <SelectDropdown
                value={form.databasePrimaryKeyMode}
                onChange={(value) => updateField("databasePrimaryKeyMode", value)}
                placeholder="Choose record key"
                options={[
                  { value: "none", label: "None" },
                  { value: "record_key", label: "Record Key" },
                  { value: "record_value", label: "Record Value" },
                  { value: "kafka", label: "Kafka" },
                ]}
              />
            </FormField>

            <BooleanRadioField
              label="Delete Enabled"
              value={form.databaseDeleteEnabled}
              onChange={(value) => updateField("databaseDeleteEnabled", value)}
              tooltip="Controls whether deletions from the source are also applied to the destination database. If true, data deleted in the source will be deleted in the destination based on the primary key."
            />

            <FormField
              label="Batch Size"
              optional
              tooltip="The number of records processed in one batch when the connector writes to the destination database. Larger values can increase throughput but may add database load."
            >
              <Input
                type="number"
                value={form.databaseBatchSize}
                onChange={(event) => updateField("databaseBatchSize", event.target.value)}
                placeholder="300"
                min={1}
              />
            </FormField>

            <FormField
              label="DB Destination Transform Mode"
              optional
              tooltip="Sets the transform mode for the destination database. Defaults to Debezium's normal format from the source topic without flat JSON or unwrap processing."
            >
              <SelectDropdown
                value={form.databaseDestinationTransformMode}
                onChange={(value) => updateField("databaseDestinationTransformMode", value)}
                placeholder="Choose transform mode"
                options={[
                  {
                    value: "io.debezium.transforms.ExtractNewRecordState",
                    label: "ExtractNewRecordState",
                  },
                  { value: "HoistField", label: "HoistField" },
                  { value: "Flatten", label: "Flatten" },
                ]}
              />
            </FormField>

            <FormField
              label="Delete Tombstone Handling"
              optional
              tooltip="Configures how the connector handles tombstone/null messages from Kafka if present. Use the default value unless special delete handling is needed."
            >
              <SelectDropdown
                value={form.databaseDeleteTombstoneHandling}
                onChange={(value) => updateField("databaseDeleteTombstoneHandling", value)}
                placeholder="Choose delete tombstone heading"
                options={[
                  { value: "drop", label: "Drop" },
                  { value: "rewrite", label: "Rewrite" },
                  { value: "tombstone", label: "Tombstone" },
                ]}
              />
            </FormField>

            <FormField
              label="Key Converter"
              optional
              tooltip="Converter for reading Kafka keys from the source topic. Usually predefined by the system and does not require user changes."
            >
              <Input
                value={form.databaseKeyConverter}
                onChange={(event) => updateField("databaseKeyConverter", event.target.value)}
                placeholder="org.apache.kafka.connect.json.JsonConverter"
              />
            </FormField>

            <FormField
              label="Converter"
              optional
              tooltip="Converter for reading Kafka message content from the source topic. For the destination database, it typically follows Debezium's normal format from the source connector."
            >
              <Input
                value={form.databaseConverter}
                onChange={(event) => updateField("databaseConverter", event.target.value)}
                placeholder="org.apache.kafka.connect.json.JsonConverter"
              />
            </FormField>
          </div>
        )}
      </div>
    </div>
  );
}

function DatabaseSourceInheritedStep({
  form,
  updateField,
  isLoadingSourceDetails,
  sourceTableOptions,
  sourceTopicOptions,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
  isLoadingSourceDetails: boolean;
  sourceTableOptions: { value: string; label: string }[];
  sourceTopicOptions: { value: string; label: string }[];
}) {
  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <FormField
        label="Source Connector Name"
        required
        tooltip="Name of the source connector that provides the CDC data for this destination."
      >
        <Input
          value={form.sourceName}
          readOnly
          className="bg-muted/50 text-muted-foreground cursor-not-allowed"
          placeholder="Choose a source connector in Step 1"
        />
      </FormField>

      <FormField
        label="Source Table / Collection"
        required
        tooltip="Name of the source table or collection that is the origin of the CDC data."
      >
        <SelectDropdown
          value={form.sourceTableCollection}
          onChange={(value) => updateField("sourceTableCollection", value)}
          placeholder={
            isLoadingSourceDetails
              ? "Loading source tables..."
              : "Choose source table / collection"
          }
          options={sourceTableOptions}
          triggerProps={{ disabled: !form.sourceName || isLoadingSourceDetails }}
        />
      </FormField>

      <FormField
        label="Source Topic"
        required
        tooltip="Kafka topic produced by the source connector and consumed by the destination connector."
      >
        <SelectDropdown
          value={form.sourceTopic}
          onChange={(value) => updateField("sourceTopic", value)}
          placeholder={isLoadingSourceDetails ? "Loading source topics..." : "Choose source topic"}
          options={sourceTopicOptions}
          triggerProps={{ disabled: !form.sourceName || isLoadingSourceDetails }}
        />
      </FormField>
    </div>
  );
}


function KafkaConnectionStep({
  form,
  updateField,
  status,
  onStatusChange,
  canRunTest,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
  status: TDatabaseConnectionStatus;
  onStatusChange: (status: TDatabaseConnectionStatus) => void;
  canRunTest: boolean;
}) {
  const [additionalRequirementOpen, setAdditionalRequirementOpen] = useState(true);
  const updateConnectionField = <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => {
    updateField(field, value);

    if (status !== "idle") {
      onStatusChange("idle");
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <KafkaConnectionStatusBanner
        status={status}
        onStatusChange={onStatusChange}
        canRunTest={canRunTest}
      />

      <FormField label="Destination Target Name" required>
        <Input
          value={form.kafkaDestinationTargetName}
          onChange={(event) =>
            updateConnectionField("kafkaDestinationTargetName", event.target.value)
          }
          placeholder="e.g kafka-target-analytics"
        />
      </FormField>

      <FormField label="Connector Name">
        <Input
          value={form.kafkaConnectorName}
          onChange={(event) => updateConnectionField("kafkaConnectorName", event.target.value)}
          placeholder="e.g mirror-mysql-orders-to-kafka-x"
        />
      </FormField>

      <FormField label="Kafka Connect Host">
        <Input
          value={form.kafkaConnectHost}
          onChange={(event) => updateConnectionField("kafkaConnectHost", event.target.value)}
          placeholder="e.g <CONNECT_HOST>"
        />
      </FormField>

      <FormField label="Kafka Connect Port">
        <Input
          type="number"
          value={form.kafkaConnectPort}
          onChange={(event) => updateConnectionField("kafkaConnectPort", event.target.value)}
          placeholder="e.g 8083"
          min={1}
        />
      </FormField>

      <FormField label="Target Cluster Alias">
        <Input
          value={form.kafkaTargetClusterAlias}
          onChange={(event) => updateConnectionField("kafkaTargetClusterAlias", event.target.value)}
          placeholder="e.g destination"
        />
      </FormField>

      <FormField label="Target Cluster Bootstrap Servers">
        <Input
          value={form.kafkaBootstrapServers}
          onChange={(event) => updateConnectionField("kafkaBootstrapServers", event.target.value)}
          placeholder="e.g 10.1.11:9092,10.1.12:9092,10.1.13:9092"
        />
      </FormField>

      <div className="rounded-lg border p-4">
        <div className="mb-4 flex items-center justify-between border-b pb-4">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
            Additional Requirement
          </span>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground rounded-sm p-1 transition-colors"
            onClick={() => setAdditionalRequirementOpen((isOpen) => !isOpen)}
            aria-label={
              additionalRequirementOpen
                ? "Collapse additional requirement"
                : "Expand additional requirement"
            }
          >
            {additionalRequirementOpen ? (
              <Minus className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>

        {additionalRequirementOpen && (
          <div className="space-y-4">
            <FormField label="Task Max" optional>
              <Input
                type="number"
                value={form.kafkaTaskMax}
                onChange={(event) => updateConnectionField("kafkaTaskMax", event.target.value)}
                placeholder="e.g 1"
                min={1}
              />
            </FormField>

            <FormField label="Replication Policy Class" optional>
              <Input
                value={form.kafkaReplicationPolicyClass}
                onChange={(event) =>
                  updateConnectionField("kafkaReplicationPolicyClass", event.target.value)
                }
                placeholder="e.g IdentityReplicationPolicy"
              />
            </FormField>

            <BooleanRadioField
              label="Emit Heartbeats Enabled"
              value={form.kafkaEmitHeartbeatsEnabled}
              onChange={(value) => updateConnectionField("kafkaEmitHeartbeatsEnabled", value)}
            />

            <BooleanRadioField
              label="Refresh Topic Enabled"
              value={form.kafkaRefreshTopicEnabled}
              onChange={(value) => updateConnectionField("kafkaRefreshTopicEnabled", value)}
            />

            <FormField label="Refresh Topics Interval" optional>
              <Input
                type="number"
                value={form.kafkaRefreshTopicsInterval}
                onChange={(event) =>
                  updateConnectionField("kafkaRefreshTopicsInterval", event.target.value)
                }
                placeholder="e.g 60"
                min={1}
              />
            </FormField>

            <BooleanRadioField
              label="Sync Topic Configs Enabled"
              value={form.kafkaSyncTopicConfigsEnabled}
              onChange={(value) => updateConnectionField("kafkaSyncTopicConfigsEnabled", value)}
            />

            <BooleanRadioField
              label="Sync Topic ACLs Enabled"
              value={form.kafkaSyncTopicAclsEnabled}
              onChange={(value) => updateConnectionField("kafkaSyncTopicAclsEnabled", value)}
            />

            <BooleanRadioField
              label="Error Log Enable"
              value={form.kafkaErrorLogEnable}
              onChange={(value) => updateConnectionField("kafkaErrorLogEnable", value)}
            />

            <FormField label="Error Tolerance" optional>
              <SelectDropdown
                value={form.kafkaErrorTolerance}
                onChange={(value) => updateConnectionField("kafkaErrorTolerance", value)}
                placeholder="Choose error tolerance"
                options={[
                  { value: "none", label: "None" },
                  { value: "all", label: "All" },
                ]}
              />
            </FormField>

            <FormField label="Raw Advanced Config" optional>
              <Input
                value={form.kafkaRawAdvancedConfig}
                onChange={(event) =>
                  updateConnectionField("kafkaRawAdvancedConfig", event.target.value)
                }
                placeholder="-"
              />
            </FormField>
          </div>
        )}
      </div>
    </div>
  );
}

function KafkaConnectionStatusBanner({
  status,
  onStatusChange,
  canRunTest,
}: {
  status: TDatabaseConnectionStatus;
  onStatusChange: (status: TDatabaseConnectionStatus) => void;
  canRunTest: boolean;
}) {
  if (status === "failed") {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-400 bg-red-50/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="text-foreground text-sm font-semibold">Kafka Not Connected</p>
            <p className="text-muted-foreground text-xs">
              The Kafka is unreachable. Please review the connection settings and try again
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 text-xs"
          disabled={!canRunTest}
          onClick={() => onStatusChange("connected")}
        >
          <RotateCcw className="mr-2 h-3.5 w-3.5" />
          Retry Test
        </Button>
      </div>
    );
  }

  if (status === "connected") {
    return (
      <div className="flex items-center gap-4 rounded-lg border border-teal-400 bg-teal-50/70 px-4 py-4">
        <CircleCheck className="h-6 w-6 shrink-0 text-teal-500" />
        <div>
          <p className="text-foreground text-sm font-semibold">Kafka Connected</p>
          <p className="text-muted-foreground text-sm">
            The Kafka connection is active and responding normally
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-lg border border-blue-400 bg-blue-50/60 px-4 py-3">
      <div className="flex items-center gap-3">
        <Wifi className="h-5 w-5 shrink-0 text-blue-500" />
        <div>
          <p className="text-foreground text-sm font-semibold">Kafka Connection Test</p>
          <p className="text-muted-foreground text-xs">
            Run a connection test to ensure the Kafka is reachable
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 text-xs"
        disabled={!canRunTest}
        onClick={() => onStatusChange("failed")}
      >
        Run Test
      </Button>
    </div>
  );
}

function KafkaOutputTransformStep({
  form,
  updateField,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
}) {
  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <FormField label="Output Format" required>
        <SelectDropdown
          value={form.kafkaOutputFormat}
          onChange={(value) => updateField("kafkaOutputFormat", value)}
          placeholder="Select output"
          options={[
            { value: "json", label: "JSON" },
            { value: "avro", label: "Avro" },
            { value: "protobuf", label: "Protobuf" },
            { value: "string", label: "String" },
          ]}
        />
      </FormField>

      <FormField label="Key Converter" required>
        <Input
          value={form.kafkaKeyConverter}
          onChange={(event) => updateField("kafkaKeyConverter", event.target.value)}
          placeholder="org.apache.kafka.connect.converters.ByteArrayConverter"
          className="bg-zinc-50"
        />
      </FormField>

      <BooleanRadioField
        label="Value Converter"
        value={form.kafkaValueConverter}
        onChange={(value) => updateField("kafkaValueConverter", value)}
        required
      />

      <FormField label="Value Converter Schema Enable" optional>
        <Input
          value={form.kafkaValueConverterSchemaEnable}
          onChange={(event) => updateField("kafkaValueConverterSchemaEnable", event.target.value)}
          placeholder="org.apache.kafka.connect.converters.ByteArrayConverter"
          className="bg-zinc-50"
        />
      </FormField>
    </div>
  );
}

function KafkaDestinationSecurityStep({
  form,
  updateField,
}: {
  form: DestinationFormState;
  updateField: <Field extends keyof DestinationFormState>(
    field: Field,
    value: DestinationFormState[Field]
  ) => void;
}) {
  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
      <FormField label="Target Kafka Security Mode" required>
        <SelectDropdown
          value={form.kafkaSecurityMode}
          onChange={(value) => updateField("kafkaSecurityMode", value)}
          placeholder="Choose Target kafka"
          options={[
            { value: "plaintext", label: "PLAINTEXT" },
            { value: "ssl", label: "SSL" },
            { value: "sasl_plaintext", label: "SASL_PLAINTEXT" },
            { value: "sasl_ssl", label: "SASL_SSL" },
          ]}
        />
      </FormField>

      <FormField label="Target SASL Mechanism">
        <SelectDropdown
          value={form.kafkaSaslMechanism}
          onChange={(value) => updateField("kafkaSaslMechanism", value)}
          placeholder="Choose SASL Mechanism"
          options={[
            { value: "plain", label: "Plain" },
            { value: "scram-sha-256", label: "SCRAM-SHA-256" },
            { value: "scram-sha-512", label: "SCRAM-SHA-512" },
          ]}
        />
      </FormField>

      <FormField label="Target SASL Username">
        <Input
          value={form.kafkaSaslUsername}
          onChange={(event) => updateField("kafkaSaslUsername", event.target.value)}
          placeholder="e.g <TARGET_KAFKA_USERNAME>"
        />
      </FormField>

      <FormField label="Target SASL Password">
        <Input
          type="password"
          value={form.kafkaSaslPassword}
          onChange={(event) => updateField("kafkaSaslPassword", event.target.value)}
          placeholder="e.g <TARGET_KAFKA_PASSWORD>"
        />
      </FormField>

      <FormField label="Target SASL JAAS Config">
        <Input
          value={form.kafkaSaslJaasConfig}
          onChange={(event) => updateField("kafkaSaslJaasConfig", event.target.value)}
          placeholder={
            'e.g org.apache.kafka.common.security.plain.PlainLoginModule required username="" password="";'
          }
        />
      </FormField>

      <FormField label="Target SSL Trustore Location">
        <Input
          value={form.kafkaSslTruststoreLocation}
          onChange={(event) => updateField("kafkaSslTruststoreLocation", event.target.value)}
          placeholder="e.g /etc/kafka/secrets/kafka.client.truststore.jks"
        />
      </FormField>

      <FormField label="Target SSL Truststore Type">
        <SelectDropdown
          value={form.kafkaSslTruststoreType}
          onChange={(value) => updateField("kafkaSslTruststoreType", value)}
          placeholder="Choose Target SSL"
          options={[
            { value: "jks", label: "JKS" },
            { value: "pkcs12", label: "PKCS12" },
            { value: "pem", label: "PEM" },
          ]}
        />
      </FormField>

      <BooleanRadioField
        label="Use Client Certificate / mTLS"
        value={form.kafkaUseClientCertificate}
        onChange={(value) => updateField("kafkaUseClientCertificate", value)}
      />

      <FormField label="Target SSL Keystore Location" optional>
        <Input
          value={form.kafkaSslKeystoreLocation}
          onChange={(event) => updateField("kafkaSslKeystoreLocation", event.target.value)}
          placeholder="e.g /etc/kafka/secrets/kafka.client.keystore.jks"
        />
      </FormField>

      <FormField label="Target SSL Keystore Password">
        <Input
          type="password"
          value={form.kafkaSslKeystorePassword}
          onChange={(event) => updateField("kafkaSslKeystorePassword", event.target.value)}
          placeholder="e.g <KEYSTORE_PASSWORD>"
        />
      </FormField>

      <FormField label="Target SSL Key Password">
        <Input
          type="password"
          value={form.kafkaSslKeyPassword}
          onChange={(event) => updateField("kafkaSslKeyPassword", event.target.value)}
          placeholder="e.g <KEY_PASSWORD>"
        />
      </FormField>

      <FormField label="SSL Endpoint Identification Algorithm">
        <Input
          value={form.kafkaSslEndpointIdentificationAlgorithm}
          onChange={(event) =>
            updateField("kafkaSslEndpointIdentificationAlgorithm", event.target.value)
          }
          placeholder="e.g http"
        />
      </FormField>
    </div>
  );
}

function TooltipBubble({
  content,
  children,
  placement = "bottom",
}: {
  content: string;
  children: React.ReactNode;
  placement?: "right" | "bottom";
}) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });

  const updatePosition = () => {
    const trigger = triggerRef.current;

    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    setPosition(
      placement === "right"
        ? {
            left: rect.right + 8,
            top: rect.top,
          }
        : {
            left: Math.max(12, rect.left - 20),
            top: rect.bottom + 8,
          }
    );
  };

  const showTooltip = () => {
    updatePosition();
    setOpen(true);
  };

  return (
    <span
      ref={triggerRef}
      className="relative inline-flex"
      onMouseEnter={showTooltip}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open &&
        createPortal(
          <span
            className={cn(
              "pointer-events-none fixed z-9999 rounded-md bg-black px-3 py-2 text-left text-sm leading-snug font-normal text-white shadow-lg",
              placement === "right"
                ? "w-[520px] before:absolute before:top-3 before:-left-1 before:h-2 before:w-2 before:rotate-45 before:bg-black"
                : "w-80 before:absolute before:-top-1 before:left-5 before:h-2 before:w-2 before:rotate-45 before:bg-black"
            )}
            style={{
              left: position.left,
              top: position.top,
            }}
          >
            {content}
          </span>,
          document.body
        )}
    </span>
  );
}

function InfoTooltip({ content }: { content: string }) {
  return (
    <TooltipBubble content={content}>
      <span className="inline-flex">
        <Info className="text-muted-foreground h-3.5 w-3.5" />
      </span>
    </TooltipBubble>
  );
}

function FormField({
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
    <div className="grid gap-2">
      <Label className="flex items-center gap-1">
        {label}
        {required && <span className="text-red-500">*</span>}
        {optional && !required && (
          <span className="text-muted-foreground font-normal">(optional)</span>
        )}
        {tooltip ? (
          <InfoTooltip content={tooltip} />
        ) : (
          <Info className="text-muted-foreground h-3.5 w-3.5" />
        )}
      </Label>
      {children}
    </div>
  );
}

function BooleanRadioField({
  label,
  value,
  onChange,
  required,
  optional = true,
  tooltip,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  optional?: boolean;
  tooltip?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label className="flex items-center gap-1">
        {label}
        {required && <span className="text-red-500">*</span>}
        {optional && <span className="text-muted-foreground font-normal">(optional)</span>}
        {tooltip ? (
          <InfoTooltip content={tooltip} />
        ) : (
          <Info className="text-muted-foreground h-3.5 w-3.5" />
        )}
      </Label>
      <div className="flex flex-col gap-2">
        {["true", "false"].map((option) => (
          <label key={option} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name={label}
              value={option}
              checked={value === option}
              onChange={(event) => onChange(event.target.value)}
              className="h-4 w-4 accent-[#172554]"
            />
            <span>{option === "true" ? "True" : "False"}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function DestinationTypeRadio({
  value,
  onChange,
  tooltip,
}: {
  value: DestinationType;
  onChange: (value: DestinationType) => void;
  tooltip?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label className="flex items-center gap-1">
        Destination Type<span className="text-red-500">*</span>
        {tooltip ? (
          <InfoTooltip content={tooltip} />
        ) : (
          <Info className="text-muted-foreground h-3.5 w-3.5" />
        )}
      </Label>
      <div className="flex items-center gap-6">
        {(["database", "kafka"] as DestinationType[]).map((type) => (
          <label key={type} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="destination-type"
              value={type}
              checked={value === type}
              onChange={() => onChange(type)}
              className="h-4 w-4 accent-[#172554]"
            />
            <span className="capitalize">{type}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
