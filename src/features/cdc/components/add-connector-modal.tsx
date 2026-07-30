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
} from "lucide-react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { ADD_CONNECTOR_STEPS as STEPS } from "../cdc.constant";
import { useAddConnectorModal } from "../cdc.hooks";
import type {
  TAddConnectorModalProps,
  TConnectorFormState,
  TDatabaseConnectionStatus,
} from "../cdc.types";
import { getCdcCreationErrorDetails } from "../cdc-error";
import OptionsIcon from "./option-icon";
import { ResetFormPopover } from "./reset-form-popover";

export function AddConnectorModal({ open, onOpenChange }: TAddConnectorModalProps) {
  const {
    step,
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
  } = useAddConnectorModal({ open, onOpenChange }, showCdcCreationError);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto sm:max-w-[700px]"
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
              This action will create a new source connector based on the information you&apos;ve
              provided.
            </p>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setConfirmationOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-general-primary text-primary-foreground"
                disabled={sourceConnectorMutation.isPending}
                onClick={() => void handleCreateNow()}
              >
                {sourceConnectorMutation.isPending ? "Creating..." : "Yes, Create Now"}
              </Button>
            </DialogFooter>
          </>
        ) : showPreview ? (
          <>
            <DialogHeader>
              <DialogTitle>Preview</DialogTitle>
            </DialogHeader>
            <SourceConnectorPreview form={connectorForm} />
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
            <DialogHeader>
              <DialogTitle>Create New Source</DialogTitle>
            </DialogHeader>

            <SourceStepper steps={STEPS} currentStep={step} />

            <div className="grid min-h-[160px] gap-4 py-4">
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-left-4 space-y-4 duration-300">
              <FormField
                label="Database Type"
                required
                tooltip="Select the type of source database to be read by the CDC."
              >
                <SelectDropdown
                  options={[
                    {
                      value: "POSTGRESQL",
                      label: "PostgreSQL - Citus",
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
                  value={connectorForm.step1.databaseType}
                  onChange={(value) => updateStepField("step1", "databaseType", value)}
                  placeholder="Select connector type"
                />
              </FormField>

              <FormField
                label="Connector Name"
                required
                tooltip="A unique name for the source connector to be created and displayed in monitoring."
              >
                <Input
                  id="name"
                  value={connectorForm.step1.connectorName}
                  onChange={(event) =>
                    updateStepField("step1", "connectorName", event.target.value)
                  }
                  placeholder="e.g. postgres-flat-1"
                />
              </FormField>

              <AdditionalRequirement>
                <FormField
                  label="Task Max"
                  optional
                  tooltip="The plugin used by the connector to read database log changes. For PostgreSQL/Citus, pgoutput is commonly used. Change only if there are technical instructions."
                >
                  <Input
                    id="task-max"
                    type="number"
                    value={connectorForm.step1.taskMax}
                    onChange={(event) => updateStepField("step1", "taskMax", event.target.value)}
                    placeholder="e.g. 1"
                    min={1}
                    max={20}
                  />
                </FormField>
              </AdditionalRequirement>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              <SourceDatabaseConnectionStatusBanner
                status={databaseConnectionStatus}
                canRunTest={databaseConnectionFieldsFilled}
                onRunTest={handleRunConnectionTest}
              />

              <FormField
                label="Database Hostname"
                required
                tooltip="The host address or IP of the source database accessible by the CDC/Kafka Connect server."
              >
                <Input
                  id="db-host"
                  value={connectorForm.step2.databaseHostname}
                  onChange={(event) =>
                    updateStepField("step2", "databaseHostname", event.target.value)
                  }
                  placeholder="e.g 172.16.2.10"
                />
              </FormField>

              <FormField
                label="Database Port"
                required
                tooltip="Source port database used for connection."
              >
                <Input
                  id="db-port"
                  value={connectorForm.step2.databasePort}
                  onChange={(event) => updateStepField("step2", "databasePort", event.target.value)}
                  placeholder="e.g 5432"
                  type="number"
                />
              </FormField>

              <FormField
                label="Database Name"
                required
                tooltip="The name of the database or database service to be used as the CDC source."
              >
                <Input
                  id="db-name"
                  value={connectorForm.step2.databaseName}
                  onChange={(event) => updateStepField("step2", "databaseName", event.target.value)}
                  placeholder="e.g postgres"
                />
              </FormField>

              <FormField
                label="Database Username"
                required
                tooltip="The username database used by the connector to read data changes. It is recommended to use a dedicated CDC user."
              >
                <Input
                  id="db-user"
                  value={connectorForm.step2.databaseUsername}
                  onChange={(event) =>
                    updateStepField("step2", "databaseUsername", event.target.value)
                  }
                  placeholder="e.g cdc"
                />
              </FormField>

              <FormField
                label="Database Password"
                required
                tooltip="The password for the database username used to connect to CDC."
              >
                <div className="relative">
                  <Input
                    id="db-pass"
                    className="pr-10"
                    type={showDatabasePassword ? "text" : "password"}
                    value={connectorForm.step2.databasePassword}
                    onChange={(event) =>
                      updateStepField("step2", "databasePassword", event.target.value)
                    }
                    placeholder="Input database password"
                  />
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
                    onClick={() => setShowDatabasePassword((isVisible) => !isVisible)}
                    aria-label={showDatabasePassword ? "Hide password" : "Show password"}
                  >
                    {showDatabasePassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </FormField>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              <FormField
                label="Schema Include List"
                required
                tooltip="The schema or database owner to be included in the CDC process, if the database supports the schema concept."
              >
                <SelectDropdown
                  value={connectorForm.step3.schemaIncludeList}
                  onChange={(value) => updateStepField("step3", "schemaIncludeList", value)}
                  placeholder="Choose schema include list"
                  options={[
                    { value: "public", label: "public" },
                    { value: "inventory", label: "inventory" },
                    { value: "sales", label: "sales" },
                  ]}
                />
              </FormField>

              <FormField
                label="Table Include List"
                required
                tooltip="List of tables whose data changes will be captured by CDC. It can include one or multiple tables in the database format."
              >
                <SelectDropdown
                  value={connectorForm.step3.tableIncludeList}
                  onChange={(value) => updateStepField("step3", "tableIncludeList", value)}
                  placeholder="Choose table include list"
                  options={[
                    { value: "public_orders", label: "public_orders" },
                    { value: "public_customers", label: "public_customers" },
                    { value: "inventory_employees", label: "inventory_employees" },
                  ]}
                />
              </FormField>

              <AdditionalRequirement>
                <FormField
                  label="Snapshot Include Collection List"
                  optional
                  tooltip="The tables included are the ones from which initial data is captured during the snapshot. This usually matches the Table Include List. Use this field only if you need to limit the initial data to specific tables."
                >
                  <SelectDropdown
                    value={connectorForm.step3.snapshotIncludeCollectionList}
                    onChange={(value) =>
                      updateStepField("step3", "snapshotIncludeCollectionList", value)
                    }
                    placeholder="Choose snapshot include collection list"
                    options={[
                      { value: "public.orders", label: "public.orders" },
                      { value: "public.customers", label: "public.customers" },
                      { value: "inventory.employees", label: "inventory.employees" },
                    ]}
                  />
                </FormField>
              </AdditionalRequirement>
            </div>
          )}

          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              <FormField
                label="Snapshot Mode"
                required
                tooltip={
                  'The connector fetches initial data when first created. "Initial" retrieves existing data and then continues to read new changes; "Initial Only" fetches only the initial data and then stops; "Never/No Data" skips the initial data and only reads new changes after the connector is active.'
                }
              >
                <SelectDropdown
                  value={connectorForm.step4.snapshotMode}
                  onChange={(value) => updateStepField("step4", "snapshotMode", value)}
                  placeholder="Choose snapshot mode"
                  options={[
                    { value: "initial", label: "Initial" },
                    { value: "initial_only", label: "Initial Only" },
                    { value: "never", label: "Never / No Data" },
                    { value: "always", label: "Always" },
                  ]}
                />
              </FormField>

              <FormField
                label="Publication Name"
                required
                tooltip="The name of the publication containing the list of tables accessible by CDC. This field applies only to PostgreSQL/Citus. If the publication has already been created by the DBA, enter its name here."
              >
                <Input
                  id="pub-name"
                  value={connectorForm.step4.publicationName}
                  onChange={(event) =>
                    updateStepField("step4", "publicationName", event.target.value)
                  }
                  placeholder="e.g publication"
                />
              </FormField>

              <AdditionalRequirement>
                <FormField
                  label="Slot Name"
                  optional
                  tooltip="The replication slot name used to store the CDC read position. This field applies only to PostgreSQL/Citus. Use a unique name to avoid conflicts with other connectors."
                >
                  <Input
                    id="slot-name"
                    value={connectorForm.step4.slotName}
                    onChange={(event) => updateStepField("step4", "slotName", event.target.value)}
                    placeholder="e.g orders_slot"
                  />
                </FormField>

                <FormField
                  label="Plugin Name"
                  optional
                  tooltip="The plugin used by PostgreSQL logical decoding. For PostgreSQL/Citus, pgoutput is commonly used. Change only if there are technical instructions."
                >
                  <SelectDropdown
                    value={connectorForm.step4.pluginName}
                    onChange={(value) => updateStepField("step4", "pluginName", value)}
                    placeholder="Select an item"
                    options={[
                      { value: "pgoutput", label: "pgoutput" },
                      { value: "decoderbufs", label: "decoderbufs" },
                      { value: "wal2json", label: "wal2json" },
                    ]}
                  />
                </FormField>

                <FormField
                  label="Tombstones On Delete"
                  optional
                  tooltip="Controls whether Debezium emits tombstone records after delete events. Keep the default unless downstream Kafka consumers require a different delete handling behavior."
                >
                  <div className="flex flex-col gap-2">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="tombstones"
                        value="true"
                        checked={connectorForm.step4.tombstonesOnDelete === "true"}
                        onChange={(event) =>
                          updateStepField("step4", "tombstonesOnDelete", event.target.value)
                        }
                        className="h-4 w-4 accent-[hsl(var(--foreground))]"
                      />
                      <span className="text-sm">True</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="tombstones"
                        value="false"
                        checked={connectorForm.step4.tombstonesOnDelete === "false"}
                        onChange={(event) =>
                          updateStepField("step4", "tombstonesOnDelete", event.target.value)
                        }
                        className="h-4 w-4 accent-[hsl(var(--foreground))]"
                      />
                      <span className="text-sm">False</span>
                    </label>
                  </div>
                </FormField>
              </AdditionalRequirement>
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
                  type="button"
                  disabled={nextDisabled}
                  onClick={handleNext}
                >
                  {step < STEPS.length ? "Next" : "Create Now"}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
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

function SourceConnectorPreview({ form }: { form: TConnectorFormState }) {
  return (
    <div className="divide-border max-h-[62vh] divide-y overflow-y-auto py-2">
      <SourcePreviewSection title="Connector Identity">
        <SourcePreviewItem label="Database Type" value={formatSourceDatabaseType(form.step1.databaseType)} />
        <SourcePreviewItem label="Connector Name" value={form.step1.connectorName} />
        <SourcePreviewItem label="Task Max" value={form.step1.taskMax} />
      </SourcePreviewSection>
      <SourcePreviewSection title="Database Connection">
        <SourcePreviewItem label="Database Hostname" value={form.step2.databaseHostname} />
        <SourcePreviewItem label="Database Port" value={form.step2.databasePort} />
        <SourcePreviewItem label="Database Username" value={form.step2.databaseUsername} />
        <SourcePreviewItem label="Database Password" value={form.step2.databasePassword ? "••••••••••••" : "-"} />
        <SourcePreviewItem label="Database Name" value={form.step2.databaseName} />
      </SourcePreviewSection>
      <SourcePreviewSection title="Source Object Scope">
        <SourcePreviewItem label="Schema Include List" value={form.step3.schemaIncludeList} />
        <SourcePreviewItem label="Table Include List" value={form.step3.tableIncludeList} />
        <SourcePreviewItem
          label="Snapshot Include Collection List"
          value={form.step3.snapshotIncludeCollectionList}
        />
      </SourcePreviewSection>
      <SourcePreviewSection title="CDC / Snapshot">
        <SourcePreviewItem label="Snapshot Mode" value={form.step4.snapshotMode} />
        <SourcePreviewItem label="Slot Name" value={form.step4.slotName} />
        <SourcePreviewItem label="Publication Name" value={form.step4.publicationName} />
        <SourcePreviewItem label="Plugin Name" value={form.step4.pluginName} />
        <SourcePreviewItem label="Tombstones On Delete" value={form.step4.tombstonesOnDelete} />
      </SourcePreviewSection>
    </div>
  );
}

function SourcePreviewSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 py-5 first:pt-2">
      <h3 className="text-foreground text-sm font-semibold">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function SourcePreviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-foreground truncate pt-1 text-sm font-medium">{value || "-"}</p>
    </div>
  );
}

function formatSourceDatabaseType(value: string) {
  if (value === "POSTGRESQL") return "PostgreSQL - Citus";
  if (value === "MYSQL") return "MySQL";
  if (value === "MARIADB") return "MariaDB";

  return value;
}


function SourceStepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  const progressWidth = `${Math.max(0, ((currentStep - 1) / (steps.length - 1)) * 80)}%`;

  return (
    <div className="mt-2 mb-10 w-full py-4">
      <div className="relative flex w-full items-center justify-between">
        <div className="bg-muted absolute top-2.5 left-[10%] h-[2px] w-[80%]" />
        <div
          className="absolute top-2.5 left-[10%] h-[2px] bg-red-500 transition-all"
          style={{ width: progressWidth }}
        />

        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isActive = currentStep === stepNumber;
          const isPast = currentStep > stepNumber;
          const tooltip =
            stepNumber === 1
              ? "This step is used to set the initial identity of the source connector. Select the database type, then enter a unique connector name to make it easy to find in monitoring. Technical settings like Task Max are placed in Additional Settings since users typically don't need to change them."
              : stepNumber === 2
                ? "This step is for entering access details to the source database. Make sure the host, port, database, username, and password are accessible from the CDC/Kafka Connect server. Use the Test Connection button to verify the connection before proceeding."
                : stepNumber === 3
                  ? "This step determines which data will be monitored by the CDC. Select the schema/database and the table you want to replicate. If you choose more than one table, Debezium typically creates a separate Kafka topic for each table."
                  : stepNumber === 4
                    ? "This step defines how the source connector captures the first dataset and how PostgreSQL/Citus tracks CDC changes. Use the defaults unless there are database-specific replication instructions."
                  : undefined;

          const marker = (
            <div
              className={cn(
                "relative z-10 flex h-5 w-5 items-center justify-center rounded-full transition-colors",
                isActive
                  ? "bg-background border-2 border-red-500"
                  : isPast
                    ? "bg-background border-2 border-red-500"
                    : "bg-muted"
              )}
            >
              <Check className={cn("h-3 w-3", isPast ? "text-red-500" : "hidden")} />
            </div>
          );

          return (
            <div key={label} className="relative flex flex-1 flex-col items-center">
              {tooltip ? (
                <TooltipBubble content={tooltip} placement="right">
                  {marker}
                </TooltipBubble>
              ) : (
                marker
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

function SourceDatabaseConnectionStatusBanner({
  status,
  canRunTest,
  onRunTest,
}: {
  status: TDatabaseConnectionStatus;
  canRunTest: boolean;
  onRunTest: () => void;
}) {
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

  if (status === "failed") {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-400 bg-red-50/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="text-foreground text-sm font-semibold">Database Connection Failed</p>
            <p className="text-muted-foreground text-xs">
              Check the host, port, database, username, and password, then run the test again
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
          Run Test
        </Button>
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

function AdditionalRequirement({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="rounded-lg border p-4">
      <div className="mb-4 flex items-center justify-between border-b pb-4">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
          Additional Requirement
        </span>
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground rounded-sm p-1 transition-colors"
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-label={open ? "Collapse additional requirement" : "Expand additional requirement"}
        >
          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </button>
      </div>

      {open && <div className="space-y-4">{children}</div>}
    </div>
  );
}

function TooltipBubble({
  content,
  children,
  placement = "bottom",
}: {
  content: string;
  children: ReactNode;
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
            top: rect.top - 38,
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
                ? "w-[560px] before:absolute before:top-11 before:-left-1 before:h-2 before:w-2 before:rotate-45 before:bg-black"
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
  children: ReactNode;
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
