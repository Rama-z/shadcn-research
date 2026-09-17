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
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Eye,
  EyeOff,
  Info,
  Link2,
  Loader2,
} from "lucide-react";
import { useRef, useState } from "react";

import {
  SOURCE_DATABASE_PROFILES as DATABASE_PROFILES,
  SOURCE_STEPPER_TOOLTIPS,
} from "./cdc-form.constants";
import { useDatabaseAwareSourceConnectorModal } from "./cdc-form.hooks";
import type {
  DatabaseAwareSourceModalProps,
  SourceDatabaseType,
  SourceField,
  SourceStep,
  TCdcAvailabilityStatus,
} from "./cdc-form.types";
import type { ConnectionTestStatus } from "./cdc-connection-test.hooks";
import OptionsIcon from "./option-icon";
import { ResetFormPopover } from "./reset-form-popover";
import { SslFileUploadField } from "./ssl-file-upload-field";
import type { SslFileUploadHandler } from "./ssl-file-upload-field";

/** Source connector form used by both create and edit flows. */
function hasConfigChanges(initialConfig: Record<string, string>, config: Record<string, string>) {
  const keys = new Set([...Object.keys(initialConfig), ...Object.keys(config)]);

  return [...keys].some((key) => (initialConfig[key] ?? "") !== (config[key] ?? ""));
}

export function DatabaseAwareSourceConnectorModal({
  open,
  onOpenChange,
  editConnectorName,
}: DatabaseAwareSourceModalProps) {
  const [discardConfirmationOpen, setDiscardConfirmationOpen] = useState(false);
  const bypassCloseGuardRef = useRef(false);
  const {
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
    databaseOptions: sourceDatabaseOptions,
    hasAvailabilityConflict,
    publicationAvailabilityStatus,
    slotAvailabilityStatus,
    updateConfig,
    selectDatabase,
    reset,
    runConnectionTest,
    handleNext,
    handleCreate,
  } = useDatabaseAwareSourceConnectorModal({ open, onOpenChange, editConnectorName });

  const hasFormData = Boolean(databaseType) || Object.values(config).some((value) => value.trim());
  const hasEditChanges = editConnectorName ? hasConfigChanges(initialConfig, config) : false;
  const hasUnsavedChanges = editConnectorName ? hasEditChanges : hasFormData;
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || bypassCloseGuardRef.current) {
      bypassCloseGuardRef.current = false;
      onOpenChange(nextOpen);
      return;
    }

    if (hasUnsavedChanges) {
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
    reset();
    setDiscardConfirmationOpen(false);
    bypassCloseGuardRef.current = true;
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[92vh] flex-col overflow-hidden sm:max-w-[700px]"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        {discardConfirmationOpen ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {editConnectorName ? "Discard Changes?" : "Keep Your Progress?"}
              </DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-base">
              {editConnectorName
                ? "This source has unsaved changes. Do you want to keep editing or discard them?"
                : "This source form has unsaved information. Do you want to keep it for later or clear the entire form?"}
            </p>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={clearAndCloseForm}>
                {editConnectorName ? "Discard Changes" : "Clear Form"}
              </Button>
              <Button
                className="bg-general-primary text-primary-foreground"
                onClick={closeAndKeepForm}
              >
                {editConnectorName ? "Keep Editing" : "Keep Form"}
              </Button>
            </DialogFooter>
          </>
        ) : confirmationOpen ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {editConnectorName ? "Ready to Edit?" : "Ready to Create?"}
              </DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-base">
              {editConnectorName
                ? "This action will update the source connector based on the information you’ve provided."
                : "This action will create a new source connector based on the information you’ve provided."}
            </p>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setConfirmationOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-general-primary text-primary-foreground"
                disabled={
                  !isFormComplete ||
                  sourceConnectorMutation.isPending ||
                  updateSourceConnectorMutation.isPending
                }
                onClick={() => void handleCreate()}
              >
                {sourceConnectorMutation.isPending || updateSourceConnectorMutation.isPending
                  ? "Saving..."
                  : editConnectorName
                    ? "Save"
                    : "Yes, Create Now"}
              </Button>
            </DialogFooter>
          </>
        ) : showPreview ? (
          <>
            <DialogHeader>
              <DialogTitle>Preview</DialogTitle>
            </DialogHeader>
            <SourceDraftPreview databaseType={databaseType} config={config} />
            <DialogFooter className="mt-4 flex w-full justify-between sm:justify-between">
              <Button variant="outline" onClick={() => setShowPreview(false)}>
                Back
              </Button>
              <Button
                className="bg-general-primary text-primary-foreground ml-auto min-w-24"
                disabled={!isFormComplete}
                onClick={() => setConfirmationOpen(true)}
              >
                {editConnectorName ? "Edit" : "Create Now"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{editConnectorName ? "Edit Source" : "Create New Source"}</DialogTitle>
            </DialogHeader>

            <SourceStepper
              steps={steps}
              currentStep={step}
              completedSteps={stepCompletion}
              onStepChange={setStep}
            />

            <div className="min-h-0 flex-1 overflow-y-auto py-4 pr-1">
              {activeStep?.key === "identity" && (
                <SourceIdentityStep
                  databaseType={databaseType}
                  config={config}
                  databaseOptions={sourceDatabaseOptions}
                  readOnly={Boolean(editConnectorName)}
                  onSelectDatabase={selectDatabase}
                  onChange={updateConfig}
                />
              )}

              {activeStep?.key === "connection" && (
                <SourceConnectionStep
                  databaseType={databaseType}
                  config={config}
                  onChange={updateConfig}
                  fallbackFields={profile?.connectionFields ?? []}
                  readOnly={Boolean(editConnectorName)}
                  connectionStatus={databaseConnectionStatus}
                  canRunTest={databaseConnectionFieldsFilled}
                  onRunTest={runConnectionTest}
                  onUploadSslFile={uploadSslFile}
                  isSslFileUploading={isUploadingSslFile}
                />
              )}

              {activeStep?.key === "scope" && (
                <SourceScopeStep
                  databaseType={databaseType}
                  config={config}
                  onChange={updateConfig}
                  fallbackFields={profile?.scopeFields ?? []}
                />
              )}

              {activeStep?.key === "capture" && (
                <SourceCaptureStep
                  databaseType={databaseType}
                  config={config}
                  onChange={updateConfig}
                  fallbackFields={profile?.captureFields ?? []}
                  readOnly={Boolean(editConnectorName)}
                  publicationAvailabilityStatus={publicationAvailabilityStatus}
                  slotAvailabilityStatus={slotAvailabilityStatus}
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
                    !stepCompletion[step - 1] || (step === steps.length && hasAvailabilityConflict)
                  }
                  onClick={handleNext}
                >
                  {step === steps.length ? "Preview" : "Next"}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type SourceConfigChange = (key: string, value: string) => void;

function SourceIdentityStep({
  databaseType,
  config,
  databaseOptions,
  readOnly,
  onSelectDatabase,
  onChange,
}: {
  databaseType: SourceDatabaseType | "";
  config: Record<string, string>;
  databaseOptions: Array<{
    value: SourceDatabaseType;
    label: string;
    icon: string;
    iconColor: string;
  }>;
  readOnly: boolean;
  onSelectDatabase: (value: string) => void;
  onChange: SourceConfigChange;
}) {
  return (
    <div className="space-y-4">
      <DraftField
        label="Database Type"
        required
        tooltip="Select the source database type that CDC will read from."
      >
        <SelectDropdown
          value={databaseType}
          onChange={onSelectDatabase}
          triggerProps={{ disabled: readOnly }}
          placeholder="Select source database type"
          options={databaseOptions.map(({ icon, iconColor, ...option }) => ({
            ...option,
            icon: <OptionsIcon value={icon} color={iconColor} />,
          }))}
        />
      </DraftField>
      <DraftInput
        label="Connector Name"
        value={config.name ?? ""}
        onChange={(value) => onChange("name", value)}
        readOnly={readOnly}
        placeholder="e.g. postgres-source-orders"
        tooltip="Unique name for the source connector shown in monitoring and connector actions."
      />
      <DraftInput
        label="Task Max"
        type="number"
        value={config["tasks.max"] ?? ""}
        onChange={(value) => onChange("tasks.max", value)}
        placeholder="e.g. 1"
        tooltip="Number of parallel tasks used by the connector. For most use cases, 1 is easier to monitor and sufficient."
      />
    </div>
  );
}

function SourceConnectionStep({
  databaseType,
  config,
  fallbackFields,
  readOnly,
  connectionStatus,
  canRunTest,
  onRunTest,
  onChange,
  onUploadSslFile,
  isSslFileUploading,
}: {
  databaseType: SourceDatabaseType | "";
  config: Record<string, string>;
  fallbackFields: SourceField[];
  readOnly: boolean;
  connectionStatus: ConnectionTestStatus;
  canRunTest: boolean;
  onRunTest: () => void;
  onChange: SourceConfigChange;
  onUploadSslFile: SslFileUploadHandler;
  isSslFileUploading: boolean;
}) {
  if (!databaseType) {
    return <DynamicFields fields={fallbackFields} config={config} onChange={onChange} />;
  }

  return (
    <div className="space-y-4">
      <DatabaseConnectionStatusBanner
        status={connectionStatus}
        canRunTest={canRunTest}
        onRunTest={() => void onRunTest()}
      />
      {databaseType === "POSTGRESQL" ? (
        <PostgreSqlConnectionStep
          config={config}
          onChange={onChange}
          readOnly={readOnly}
          onUploadSslFile={onUploadSslFile}
          isSslFileUploading={isSslFileUploading}
        />
      ) : databaseType === "SQLSERVER" ? (
        <SqlServerConnectionStep config={config} onChange={onChange} />
      ) : databaseType === "ORACLEDB" ? (
        <OracleConnectionStep config={config} onChange={onChange} readOnly={readOnly} />
      ) : (
        <MySqlConnectionStep config={config} onChange={onChange} databaseType={databaseType} />
      )}
    </div>
  );
}

function SourceScopeStep({
  databaseType,
  config,
  fallbackFields,
  onChange,
}: {
  databaseType: SourceDatabaseType | "";
  config: Record<string, string>;
  fallbackFields: SourceField[];
  onChange: SourceConfigChange;
}) {
  if (databaseType === "POSTGRESQL") {
    return <PostgreSqlScopeStep config={config} onChange={onChange} />;
  }
  if (databaseType === "MYSQL" || databaseType === "MARIADB") {
    return <MySqlScopeStep config={config} onChange={onChange} databaseType={databaseType} />;
  }
  if (databaseType === "SQLSERVER") {
    return <SqlServerScopeStep config={config} onChange={onChange} />;
  }
  if (databaseType === "ORACLEDB") {
    return <OracleScopeStep config={config} onChange={onChange} />;
  }
  return <DynamicFields fields={fallbackFields} config={config} onChange={onChange} />;
}

function SourceCaptureStep({
  databaseType,
  config,
  fallbackFields,
  readOnly,
  publicationAvailabilityStatus,
  slotAvailabilityStatus,
  onChange,
}: {
  databaseType: SourceDatabaseType | "";
  config: Record<string, string>;
  fallbackFields: SourceField[];
  readOnly: boolean;
  publicationAvailabilityStatus: TCdcAvailabilityStatus;
  slotAvailabilityStatus: TCdcAvailabilityStatus;
  onChange: SourceConfigChange;
}) {
  if (databaseType === "POSTGRESQL") {
    return (
      <PostgreSqlSnapshotStep
        config={config}
        onChange={onChange}
        readOnly={readOnly}
        publicationAvailabilityStatus={publicationAvailabilityStatus}
        slotAvailabilityStatus={slotAvailabilityStatus}
      />
    );
  }
  if (databaseType === "MYSQL" || databaseType === "MARIADB" || databaseType === "SQLSERVER") {
    return <MySqlSnapshotStep config={config} onChange={onChange} databaseType={databaseType} />;
  }
  if (databaseType === "ORACLEDB") {
    return <OracleSnapshotStep config={config} onChange={onChange} />;
  }
  return <DynamicFields fields={fallbackFields} config={config} onChange={onChange} />;
}

function PostgreSqlConnectionStep({
  config,
  onChange,
  readOnly = false,
  onUploadSslFile,
  isSslFileUploading = false,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  readOnly?: boolean;
  onUploadSslFile?: SslFileUploadHandler;
  isSslFileUploading?: boolean;
}) {
  const sslMode = config["database.sslmode"] ?? "disable";
  const sslEnabled = sslMode !== "disable";

  return (
    <div className="space-y-4">
      <DraftInput
        label="Database Hostname"
        value={config["database.hostname"] ?? ""}
        onChange={(value) => onChange("database.hostname", value)}
        placeholder="<SOURCE_DB_HOST>"
        tooltip="Host or IP address of the source database that can be accessed by CDC/Kafka Connect."
      />
      <DraftInput
        label="Database Port"
        type="number"
        value={config["database.port"] ?? ""}
        onChange={(value) => onChange("database.port", value)}
        placeholder="5432"
        tooltip="Port used to connect to the source database."
      />
      <DraftInput
        label="Database Username"
        value={config["database.user"] ?? ""}
        onChange={(value) => onChange("database.user", value)}
        placeholder="cdc_user"
        tooltip="Username used by the connector to read source changes. A dedicated CDC user is useful."
      />
      <DraftInput
        label="Database Password"
        type="password"
        value={config["database.password"] ?? ""}
        onChange={(value) => onChange("database.password", value)}
        placeholder="<CDC_PASSWORD>"
        tooltip="Password for the CDC database user."
      />
      <DraftInput
        label="Database Name"
        value={config["database.dbname"] ?? ""}
        onChange={(value) => onChange("database.dbname", value)}
        readOnly={readOnly}
        placeholder="source_db"
        tooltip="Database or service name used as the source context for CDC."
      />
      <DraftField
        label="Use SSL"
        optional
        tooltip="Enable SSL for the PostgreSQL source connection. Certificate paths are read from the Kafka Connect server."
      >
        <button
          type="button"
          role="switch"
          aria-label="Use SSL"
          aria-checked={sslEnabled}
          onClick={() =>
            onChange(
              "database.sslmode",
              sslEnabled ? "disable" : sslMode === "disable" ? "prefer" : sslMode
            )
          }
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
      </DraftField>
      {sslEnabled && (
        <div className="border-border/80 bg-muted/10 space-y-4 rounded-lg border border-dashed p-4">
          <div>
            <p className="text-foreground text-sm font-semibold">SSL Certificates</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Each certificate or key is optional. Upload only the files required by PostgreSQL.
            </p>
          </div>
          <DraftField
            label="SSL Mode"
            optional
            tooltip="Controls how strictly PostgreSQL validates the SSL connection."
          >
            <SelectDropdown
              value={sslMode}
              onChange={(value) => onChange("database.sslmode", value)}
              options={[
                { value: "disable", label: "disable" },
                { value: "allow", label: "allow" },
                { value: "prefer", label: "prefer" },
                { value: "require", label: "require" },
                { value: "verify-ca", label: "verify-ca" },
                { value: "verify-full", label: "verify-full" },
              ]}
            />
          </DraftField>
          <SslFileUploadField
            field="sslRootCert"
            target="POSTGRESQL"
            label="Upload SSL Root Certificate"
            path={config["database.sslrootcert"] ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DraftInput
            label="SSL Root Certificate"
            optional
            readOnly
            value={config["database.sslrootcert"] ?? ""}
            onChange={() => undefined}
            placeholder="/data/ssl/db/postgresql-ssl/ca.crt"
            tooltip="Path to the PostgreSQL CA/root certificate on the Kafka Connect server."
          />
          <SslFileUploadField
            field="sslCert"
            target="POSTGRESQL"
            label="Upload SSL Client Certificate"
            path={config["database.sslcert"] ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DraftInput
            label="SSL Client Certificate"
            optional
            readOnly
            value={config["database.sslcert"] ?? ""}
            onChange={() => undefined}
            placeholder="/data/ssl/db/postgresql-ssl/client.crt"
            tooltip="Path to the PostgreSQL client certificate on the Kafka Connect server."
          />
          <SslFileUploadField
            field="sslKey"
            target="POSTGRESQL"
            label="Upload SSL Client Key"
            path={config["database.sslkey"] ?? ""}
            onUploadSslFile={onUploadSslFile}
            isUploading={isSslFileUploading}
            optional
          />
          <DraftInput
            label="SSL Client Key"
            optional
            readOnly
            value={config["database.sslkey"] ?? ""}
            onChange={() => undefined}
            placeholder="/data/ssl/db/postgresql-ssl/client-key.pem"
            tooltip="Path to the PostgreSQL client private key on the Kafka Connect server."
          />
        </div>
      )}
    </div>
  );
}

function MySqlConnectionStep({
  config,
  onChange,
  databaseType,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  databaseType: "MYSQL" | "MARIADB";
}) {
  const databasePlaceholder = databaseType === "MARIADB" ? "mariadb_cdc" : "inventory";
  const showTooltips = databaseType === "MYSQL" || databaseType === "MARIADB";
  const databaseIncludeTooltip =
    databaseType === "MARIADB"
      ? "Database name(s) included in CDC for MariaDB. This is used as the database include list."
      : "Database name(s) included in CDC for MySQL. This is used as the database include list.";

  return (
    <div className="space-y-4">
      <DraftInput
        label="Database Hostname"
        value={config["database.hostname"] ?? ""}
        onChange={(value) => onChange("database.hostname", value)}
        placeholder="<SOURCE_DB_HOST>"
        tooltip={
          showTooltips
            ? "Host or IP address of the source database that can be accessed by CDC/Kafka Connect."
            : undefined
        }
      />
      <DraftInput
        label="Database Port"
        type="number"
        value={config["database.port"] ?? ""}
        onChange={(value) => onChange("database.port", value)}
        placeholder="3306"
        tooltip={showTooltips ? "Port used to connect to the source database." : undefined}
      />
      <DraftInput
        label="Database Username"
        value={config["database.user"] ?? ""}
        onChange={(value) => onChange("database.user", value)}
        placeholder="cdc_user"
        tooltip={
          showTooltips
            ? "Username used by the connector to read source changes. A dedicated CDC user is useful."
            : undefined
        }
      />
      <DraftInput
        label="Database Password"
        type="password"
        value={config["database.password"] ?? ""}
        onChange={(value) => onChange("database.password", value)}
        placeholder="<CDC_PASSWORD>"
        tooltip={showTooltips ? "Password for the CDC database user." : undefined}
      />
      <DraftInput
        label="Database Include List"
        value={config["database.include.list"] ?? ""}
        onChange={(value) => onChange("database.include.list", value)}
        placeholder={databasePlaceholder}
        tooltip={showTooltips ? databaseIncludeTooltip : undefined}
      />
    </div>
  );
}

function SqlServerConnectionStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftInput
        label="Database Hostname"
        value={config["database.hostname"] ?? ""}
        onChange={(value) => onChange("database.hostname", value)}
        placeholder="<SOURCE_DB_HOST>"
        tooltip="Host or IP address of the source database that can be accessed by CDC/Kafka Connect."
      />
      <DraftInput
        label="Database Port"
        type="number"
        value={config["database.port"] ?? ""}
        onChange={(value) => onChange("database.port", value)}
        placeholder="1433"
        tooltip="Port used to connect to the source database."
      />
      <DraftInput
        label="Database Username"
        value={config["database.user"] ?? ""}
        onChange={(value) => onChange("database.user", value)}
        placeholder="cdc_user"
        tooltip="Username used by the connector to read source changes. A dedicated CDC user is useful."
      />
      <DraftInput
        label="Database Password"
        type="password"
        value={config["database.password"] ?? ""}
        onChange={(value) => onChange("database.password", value)}
        placeholder="<CDC_PASSWORD>"
        tooltip="Password for the CDC database user."
      />
      <DraftInput
        label="Database Names"
        value={config["database.names"] ?? ""}
        onChange={(value) => onChange("database.names", value)}
        placeholder="SalesDB"
        tooltip="SQL Server database name(s) that contain CDC-enabled tables."
      />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftField
          label="Database Encrypt"
          optional
          tooltip="Controls whether the SQL Server connection uses encryption. Use the default unless TLS is required by the environment."
        >
          <SelectDropdown
            value={config["database.encrypt"] ?? ""}
            onChange={(value) => onChange("database.encrypt", value)}
            placeholder="Select value"
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DraftField>
      </ExtraFieldsSection>
    </div>
  );
}

function OracleConnectionStep({
  config,
  onChange,
  readOnly = false,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="space-y-4">
      <DraftInput
        label="Database Hostname"
        value={config["database.hostname"] ?? ""}
        onChange={(value) => onChange("database.hostname", value)}
        placeholder="<SOURCE_DB_HOST>"
        tooltip="Host or IP address of the source database that can be accessed by CDC/Kafka Connect."
      />
      <DraftInput
        label="Database Port"
        type="number"
        value={config["database.port"] ?? ""}
        onChange={(value) => onChange("database.port", value)}
        placeholder="1521"
        tooltip="Port used to connect to the source database."
      />
      <DraftInput
        label="Database Username"
        value={config["database.user"] ?? ""}
        onChange={(value) => onChange("database.user", value)}
        placeholder="cdc_user"
        tooltip="Username used by the connector to read source changes. A dedicated CDC user is useful."
      />
      <DraftInput
        label="Database Password"
        type="password"
        value={config["database.password"] ?? ""}
        onChange={(value) => onChange("database.password", value)}
        placeholder="<CDC_PASSWORD>"
        tooltip="Password for the CDC database user."
      />
      <DraftInput
        label="CDB / Database Name"
        value={config["database.dbname"] ?? ""}
        onChange={(value) => onChange("database.dbname", value)}
        readOnly={readOnly}
        placeholder="XE"
        tooltip="Oracle CDB/database name used by the connector. For PDB environments, also fill PDB Name."
      />
      <DraftInput
        label="PDB Name"
        value={config["database.pdb.name"] ?? ""}
        onChange={(value) => onChange("database.pdb.name", value)}
        readOnly={readOnly}
        placeholder="XEPDB1"
        tooltip="Oracle pluggable database name used by the source connector."
      />
    </div>
  );
}

function PostgreSqlScopeStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftInput
        label="Schema Include List"
        value={config["schema.include.list"] ?? ""}
        onChange={(value) => onChange("schema.include.list", value)}
        placeholder="Schema"
        tooltip="Schema or owner scope included in CDC, if the database supports schemas."
      />
      <DraftInput
        label="Table Include List"
        value={config["table.include.list"] ?? ""}
        onChange={(value) => onChange("table.include.list", value)}
        placeholder="Schema.TableName"
        tooltip="List of source tables whose changes will be captured by CDC. One or multiple tables can be provided using the database-specific format."
      />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftInput
          label="Snapshot Include Collection List"
          optional
          value={config["snapshot.include.collection.list"] ?? ""}
          onChange={(value) => onChange("snapshot.include.collection.list", value)}
          placeholder="public.orders"
          tooltip="Tables included in the initial snapshot. Usually follows Table Include List; use only when initial data loading needs to be restricted."
        />
      </ExtraFieldsSection>
    </div>
  );
}

function PostgreSqlSnapshotStep({
  config,
  onChange,
  readOnly = false,
  publicationAvailabilityStatus,
  slotAvailabilityStatus,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  readOnly?: boolean;
  publicationAvailabilityStatus?: TCdcAvailabilityStatus;
  slotAvailabilityStatus?: TCdcAvailabilityStatus;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftField
        label="Snapshot Mode"
        required
        tooltip="Controls how the connector loads existing data when first created. Initial loads existing data then streams changes; Initial Only loads existing data only; Never/No Data skips existing data and reads new changes only."
      >
        <SelectDropdown
          value={config["snapshot.mode"] ?? ""}
          onChange={(value) => onChange("snapshot.mode", value)}
          placeholder="Select snapshot mode"
          options={[
            { value: "initial", label: "Initial" },
            { value: "initial_only", label: "Initial Only" },
            { value: "never", label: "Never / No Data" },
          ]}
        />
      </DraftField>
      <DraftInput
        label="Publication Name"
        value={config["publication.name"] ?? ""}
        onChange={(value) => onChange("publication.name", value)}
        placeholder="dbz_publication"
        tooltip="Publication name that contains the list of tables allowed for CDC. Only applies to PostgreSQL/Citus."
      />
      <AvailabilityMessage label="Publication name" status={publicationAvailabilityStatus} />
      <DraftInput
        label="Slot Name"
        value={config["slot.name"] ?? ""}
        onChange={(value) => onChange("slot.name", value)}
        readOnly={readOnly}
        placeholder="e.g. cdc_slot_orders"
        tooltip="Unique replication slot name used to store CDC read position. It can be set during creation but cannot be changed afterward."
      />
      <AvailabilityMessage label="Slot name" status={slotAvailabilityStatus} />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftField
          label="Plugin Name"
          optional
          tooltip="PostgreSQL logical decoding plugin used to read database changes. Usually pgoutput."
        >
          <SelectDropdown
            value={config["plugin.name"] ?? ""}
            onChange={(value) => onChange("plugin.name", value)}
            triggerProps={{ disabled: readOnly }}
            placeholder="Select plugin"
            options={[{ value: "pgoutput", label: "pgoutput" }]}
          />
        </DraftField>
        <DraftField
          label="Tombstones On Delete"
          optional
          tooltip="Controls whether delete events are followed by an extra null/tombstone message in Kafka. Use true mainly for compacted topics or downstream systems that need tombstones."
        >
          <SelectDropdown
            value={config["tombstones.on.delete"] ?? ""}
            onChange={(value) => onChange("tombstones.on.delete", value)}
            placeholder="Select value"
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DraftField>
        <DraftField
          label="Publication Autocreate Mode"
          optional
          tooltip="Controls whether Debezium automatically creates the PostgreSQL publication for all tables, filtered tables, or not at all."
        >
          <SelectDropdown
            value={config["publication.autocreate.mode"] ?? "filtered"}
            onChange={(value) => onChange("publication.autocreate.mode", value)}
            placeholder="Select publication autocreate mode"
            options={[
              { value: "all_tables", label: "all_tables" },
              { value: "filtered", label: "filtered" },
              { value: "disabled", label: "disabled" },
            ]}
          />
        </DraftField>
      </ExtraFieldsSection>
    </div>
  );
}

function MySqlScopeStep({
  config,
  onChange,
  databaseType,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  databaseType: "MYSQL" | "MARIADB";
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);
  const tablePlaceholder = "Schema.TableName";
  const showTooltips = databaseType === "MYSQL" || databaseType === "MARIADB";

  return (
    <div className="space-y-4">
      <DraftInput
        label="Table Include List"
        value={config["table.include.list"] ?? ""}
        onChange={(value) => onChange("table.include.list", value)}
        placeholder={tablePlaceholder}
        tooltip={
          showTooltips
            ? "List of source tables whose changes will be captured by CDC. One or multiple tables can be provided using the database-specific format."
            : undefined
        }
      />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftInput
          label="Snapshot Include Collection List"
          optional
          value={config["snapshot.include.collection.list"] ?? ""}
          onChange={(value) => onChange("snapshot.include.collection.list", value)}
          placeholder={tablePlaceholder}
          tooltip={
            showTooltips
              ? "Tables included in the initial snapshot. Usually follows Table Include List; use only when initial data loading needs to be restricted."
              : undefined
          }
        />
      </ExtraFieldsSection>
    </div>
  );
}

function SqlServerScopeStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftInput
        label="Schema Include List"
        value={config["schema.include.list"] ?? ""}
        onChange={(value) => onChange("schema.include.list", value)}
        placeholder="Schema"
        tooltip="Schema or owner scope included in CDC, if the database supports schemas."
      />
      <DraftInput
        label="Table Include List"
        value={config["table.include.list"] ?? ""}
        onChange={(value) => onChange("table.include.list", value)}
        placeholder="Schema.TableName"
        tooltip="List of source tables whose changes will be captured by CDC. One or multiple tables can be provided using the database-specific format."
      />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftInput
          label="Snapshot Include Collection List"
          optional
          value={config["snapshot.include.collection.list"] ?? ""}
          onChange={(value) => onChange("snapshot.include.collection.list", value)}
          placeholder="SalesDB.dbo.orders"
          tooltip="Tables included in the initial snapshot. Usually follows Table Include List; use only when initial data loading needs to be restricted."
        />
      </ExtraFieldsSection>
    </div>
  );
}

function OracleScopeStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftInput
        label="Schema Include List"
        value={config["schema.include.list"] ?? ""}
        onChange={(value) => onChange("schema.include.list", value)}
        placeholder="Schema"
        tooltip="Schema or owner scope included in CDC, if the database supports schemas."
      />
      <DraftInput
        label="Table Include List"
        value={config["table.include.list"] ?? ""}
        onChange={(value) => onChange("table.include.list", value)}
        placeholder="Schema.TableName"
        tooltip="List of source tables whose changes will be captured by CDC. One or multiple tables can be provided using the database-specific format."
      />
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftInput
          label="Snapshot Include Collection List"
          optional
          value={config["snapshot.include.collection.list"] ?? ""}
          onChange={(value) => onChange("snapshot.include.collection.list", value)}
          placeholder="SOURCE_CDC.ORDERS"
          tooltip="Tables included in the initial snapshot. Usually follows Table Include List; use only when initial data loading needs to be restricted."
        />
      </ExtraFieldsSection>
    </div>
  );
}

function MySqlSnapshotStep({
  config,
  onChange,
  databaseType,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
  databaseType: "MYSQL" | "MARIADB" | "SQLSERVER";
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);
  const showTooltips =
    databaseType === "MYSQL" || databaseType === "MARIADB" || databaseType === "SQLSERVER";

  return (
    <div className="space-y-4">
      <DraftField
        label="Snapshot Mode"
        required
        tooltip={
          showTooltips
            ? "Controls how the connector loads existing data when first created. Initial loads existing data then streams changes; Initial Only loads existing data only; Never/No Data skips existing data and reads new changes only."
            : undefined
        }
      >
        <SelectDropdown
          value={config["snapshot.mode"] ?? ""}
          onChange={(value) => onChange("snapshot.mode", value)}
          placeholder="Select snapshot mode"
          options={[
            { value: "initial", label: "Initial" },
            { value: "initial_only", label: "Initial Only" },
            { value: "never", label: "Never / No Data" },
          ]}
        />
      </DraftField>
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftField
          label="Tombstones On Delete"
          optional
          tooltip={
            showTooltips
              ? "Controls whether delete events are followed by an extra null/tombstone message in Kafka. Use true mainly for compacted topics or downstream systems that need tombstones."
              : undefined
          }
        >
          <SelectDropdown
            value={config["tombstones.on.delete"] ?? ""}
            onChange={(value) => onChange("tombstones.on.delete", value)}
            placeholder="Select value"
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DraftField>
      </ExtraFieldsSection>
    </div>
  );
}

function OracleSnapshotStep({
  config,
  onChange,
}: {
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const [showExtraFields, setShowExtraFields] = useState(false);

  return (
    <div className="space-y-4">
      <DraftField
        label="Snapshot Mode"
        required
        tooltip="Controls how the connector loads existing data when first created. Initial loads existing data then streams changes; Initial Only loads existing data only; Never/No Data skips existing data and reads new changes only."
      >
        <SelectDropdown
          value={config["snapshot.mode"] ?? ""}
          onChange={(value) => onChange("snapshot.mode", value)}
          placeholder="Select snapshot mode"
          options={[
            { value: "initial", label: "Initial" },
            { value: "initial_only", label: "Initial Only" },
            { value: "never", label: "Never / No Data" },
          ]}
        />
      </DraftField>
      <ExtraFieldsSection open={showExtraFields} onOpenChange={setShowExtraFields}>
        <DraftField
          label="Tombstones On Delete"
          optional
          tooltip="Controls whether delete events are followed by an extra null/tombstone message in Kafka. Use true mainly for compacted topics or downstream systems that need tombstones."
        >
          <SelectDropdown
            value={config["tombstones.on.delete"] ?? ""}
            onChange={(value) => onChange("tombstones.on.delete", value)}
            placeholder="Select value"
            options={[
              { value: "false", label: "False" },
              { value: "true", label: "True" },
            ]}
          />
        </DraftField>
        <DraftField
          label="Decimal Handling Mode"
          optional
          tooltip="Controls how Oracle NUMBER/decimal values are represented in Kafka."
        >
          <SelectDropdown
            value={config["decimal.handling.mode"] ?? ""}
            onChange={(value) => onChange("decimal.handling.mode", value)}
            placeholder="Select handling mode"
            options={[
              { value: "precise", label: "Precise" },
              { value: "double", label: "Double" },
              { value: "string", label: "String" },
            ]}
          />
        </DraftField>
      </ExtraFieldsSection>
    </div>
  );
}

function SourceDraftPreview({
  databaseType,
  config,
}: {
  databaseType: SourceDatabaseType | "";
  config: Record<string, string>;
}) {
  const previewSections = getSourcePreviewSections(databaseType, config);

  return (
    <div className="divide-border max-h-[62vh] divide-y overflow-y-auto py-2">
      {previewSections.map((section) => (
        <section key={section.title} className="space-y-3 py-5 first:pt-2">
          <h3 className="text-foreground text-sm font-semibold">{section.title}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {section.items.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-muted-foreground text-xs">{label}</p>
                <p className="text-foreground truncate pt-1 text-sm font-medium">{value || "-"}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

type SourcePreviewItem = readonly [label: string, value: string | undefined];

type SourcePreviewSection = {
  title: string;
  items: SourcePreviewItem[];
};

function getSourcePreviewSections(
  databaseType: SourceDatabaseType | "",
  config: Record<string, string>
): SourcePreviewSection[] {
  const databaseConnectionItems: SourcePreviewItem[] = [
    ["Database Hostname", config["database.hostname"]],
    ["Database Port", config["database.port"]],
    ["Database Username", config["database.user"]],
    ["Database Password", config["database.password"] ? "••••••••••••" : ""],
  ];

  if (databaseType === "MYSQL" || databaseType === "MARIADB") {
    databaseConnectionItems.push(["Database Include List", config["database.include.list"]]);
  } else if (databaseType === "SQLSERVER") {
    databaseConnectionItems.push(
      ["Database Names", config["database.names"]],
      ["Database Encrypt", config["database.encrypt"]]
    );
  } else if (databaseType === "ORACLEDB") {
    databaseConnectionItems.push(
      ["CDB / Database Name", config["database.dbname"]],
      ["PDB Name", config["database.pdb.name"]]
    );
  } else {
    databaseConnectionItems.push(
      ["Database Name", config["database.dbname"]],
      ["SSL Mode", config["database.sslmode"]],
      ["SSL Root Certificate", config["database.sslrootcert"]],
      ["SSL Client Certificate", config["database.sslcert"]],
      ["SSL Client Key", config["database.sslkey"]]
    );
  }

  const sourceScopeItems: SourcePreviewItem[] = [];

  if (databaseType !== "MYSQL" && databaseType !== "MARIADB") {
    sourceScopeItems.push(["Schema Include List", config["schema.include.list"]]);
  }

  sourceScopeItems.push(
    ["Table Include List", config["table.include.list"]],
    ["Snapshot Include Collection List", config["snapshot.include.collection.list"]]
  );

  const captureItems: SourcePreviewItem[] = [["Snapshot Mode", config["snapshot.mode"]]];

  if (databaseType === "POSTGRESQL") {
    captureItems.push(
      ["Publication Name", config["publication.name"]],
      ["Slot Name", config["slot.name"]],
      ["Plugin Name", config["plugin.name"]],
      ["Tombstones On Delete", config["tombstones.on.delete"]],
      ["Publication Autocreate Mode", config["publication.autocreate.mode"]]
    );
  } else if (databaseType === "ORACLEDB") {
    captureItems.push(
      ["Tombstones On Delete", config["tombstones.on.delete"]],
      ["Decimal Handling Mode", config["decimal.handling.mode"]]
    );
  } else {
    captureItems.push(["Tombstones On Delete", config["tombstones.on.delete"]]);
  }

  return [
    {
      title: "Source Connector Configuration",
      items: [
        ["Database Type", DATABASE_PROFILES[databaseType as SourceDatabaseType]?.label ?? "-"],
        ["Connector Name", config.name],
        ["Connector Class", config["connector.class"]],
        ["Task Max", config["tasks.max"]],
      ],
    },
    { title: "Database Connection", items: databaseConnectionItems },
    { title: "Source Object Scope", items: sourceScopeItems },
    { title: "CDC / Snapshot", items: captureItems },
  ];
}

function DatabaseConnectionStatusBanner({
  status,
  canRunTest,
  onRunTest,
}: {
  status: ConnectionTestStatus;
  canRunTest: boolean;
  onRunTest: () => void;
}) {
  if (status === "connected") {
    return (
      <div className="flex items-center gap-4 rounded-lg border border-teal-400 bg-teal-50/70 px-4 py-4 dark:border-teal-500/70 dark:bg-teal-950/60">
        <CircleCheck className="h-6 w-6 shrink-0 text-teal-500 dark:text-teal-300" />
        <div>
          <p className="text-foreground text-sm font-semibold">Database Connected</p>
          <p className="text-muted-foreground text-sm dark:text-teal-100/85">
            The database connection is active and responding normally
          </p>
        </div>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-400 bg-red-50/70 px-4 py-3 dark:border-red-500/70 dark:bg-red-950/60">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 dark:text-red-300" />
          <div>
            <p className="text-foreground text-sm font-semibold">Database Connection Failed</p>
            <p className="text-muted-foreground text-xs dark:text-red-100/85">
              Check the host, port, database, username, and password, then run the test again
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 text-xs dark:border-red-300/60 dark:bg-red-950/40 dark:text-red-50 dark:hover:bg-red-900/70 dark:disabled:opacity-75"
          disabled={!canRunTest}
          onClick={onRunTest}
        >
          Run Test
        </Button>
      </div>
    );
  }

  const isTesting = status === "testing";

  return (
    <div className="flex items-center justify-between rounded-lg border border-blue-400 bg-blue-50/60 px-4 py-3 dark:border-blue-500/70 dark:bg-blue-950/60">
      <div className="flex items-center gap-3">
        <Link2 className="h-5 w-5 shrink-0 text-blue-500 dark:text-blue-300" />
        <div>
          <p className="text-foreground text-sm font-semibold">Database Connection Test</p>
          <p className="text-muted-foreground text-xs dark:text-blue-100/85">
            Run a connection test to ensure the database is reachable
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 text-xs dark:border-blue-300/60 dark:bg-blue-900/50 dark:text-blue-50 dark:hover:bg-blue-800/70 dark:disabled:opacity-75"
        disabled={!canRunTest || isTesting}
        onClick={onRunTest}
      >
        {isTesting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {isTesting ? "Testing..." : "Run Test"}
      </Button>
    </div>
  );
}

function AvailabilityMessage({
  status,
  label,
}: {
  status?: TCdcAvailabilityStatus;
  label: string;
}) {
  if (!status || status === "idle") return null;

  const content = {
    checking: {
      text: `Checking ${label} availability...`,
      className: "text-blue-600",
    },
    available: {
      text: `${label} is safe to use`,
      className: "text-emerald-600",
    },
    unavailable: {
      text: `${label} is already in use`,
      className: "text-red-600",
    },
    error: {
      text: `Unable to check ${label} availability`,
      className: "text-amber-600",
    },
  }[status];

  return (
    <p className={cn("-mt-1 text-xs font-medium", content.className)} role="status">
      {content.text}
    </p>
  );
}

function ExtraFieldsSection({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left text-sm font-medium"
        onClick={() => onOpenChange(!open)}
      >
        Additional fields
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && <div className="mt-4 space-y-4 border-t pt-4">{children}</div>}
    </section>
  );
}

function DynamicFields({
  fields,
  config,
  onChange,
}: {
  fields: SourceField[];
  config: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <DraftInput
          key={field.key}
          label={field.label}
          type={field.type}
          value={config[field.key] ?? ""}
          onChange={(value) => onChange(field.key, value)}
          placeholder={field.placeholder}
        />
      ))}
    </div>
  );
}

function DraftInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  optional = false,
  tooltip,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: SourceField["type"];
  optional?: boolean;
  tooltip?: string;
  readOnly?: boolean;
}) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <DraftField label={label} required={!optional} optional={optional} tooltip={tooltip}>
      <div className="relative">
        <Input
          type={isPassword && showPassword ? "text" : type}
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
    </DraftField>
  );
}

function DraftField({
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

function SourceStepper({
  steps,
  currentStep,
  completedSteps,
  onStepChange,
}: {
  steps: SourceStep[];
  currentStep: number;
  completedSteps: boolean[];
  onStepChange: (step: number) => void;
}) {
  const progressWidth = `${((currentStep - 1) / Math.max(steps.length - 1, 1)) * 80}%`;

  return (
    <div className="relative mt-2 mb-6 flex shrink-0 items-start overflow-visible py-2">
      <div className="bg-muted absolute top-5 left-[10%] h-0.5 w-[80%] dark:bg-neutral-700" />
      <div
        className="absolute top-5 left-[10%] h-0.5 bg-red-500 transition-all duration-300 dark:bg-red-400"
        style={{ width: progressWidth }}
      />
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const completed = completedSteps[index] && completedSteps.slice(0, index).every(Boolean);
        const tooltip = SOURCE_STEPPER_TOOLTIPS[step.key];
        const content = (
          <button
            type="button"
            disabled={!completed}
            onClick={() => onStepChange(stepNumber)}
            className="flex w-full min-w-0 cursor-pointer flex-col items-center gap-2 rounded-md text-center transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:opacity-100 dark:focus-visible:ring-red-400 dark:disabled:opacity-100"
            aria-current={stepNumber === currentStep ? "step" : undefined}
          >
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full transition-colors",
                completed
                  ? "bg-background border-2 border-red-500 text-red-500 dark:border-red-400 dark:text-red-300"
                  : stepNumber === currentStep
                    ? "bg-background border-2 border-red-500 dark:border-red-400"
                    : "bg-muted border border-neutral-300 dark:border-neutral-600 dark:bg-neutral-800"
              )}
            >
              {completed && <Check className="h-3.5 w-3.5" />}
            </span>
            <span
              className={cn(
                "text-[10px] leading-[1.15] whitespace-pre-wrap",
                stepNumber === currentStep
                  ? "text-foreground font-semibold dark:text-white"
                  : "text-muted-foreground/60 dark:text-neutral-300"
              )}
            >
              {step.label}
            </span>
          </button>
        );

        return (
          <div
            key={step.key}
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
