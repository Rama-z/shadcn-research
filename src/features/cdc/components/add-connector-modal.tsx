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
import { Check, CircleCheck, Eye, EyeOff, Info, Link2, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import OptionsIcon from "./option-icon";

const STEPS = [
  "Connector\nIdentity",
  "Database\nConnection",
  "Source Object\nScope",
  "CDC/\nSnapshot",
  "Kafka",
];

type ConnectorFormState = {
  step1: {
    databaseType: string;
    connectorName: string;
    taskMax: string;
  };
  step2: {
    databaseHostname: string;
    databasePort: string;
    databaseUsername: string;
    databasePassword: string;
    databaseName: string;
    taskMax: string;
  };
  step3: {
    schemaIncludeList: string;
    tableIncludeList: string;
    snapshotIncludeCollectionList: string;
  };
  step4: {
    snapshotMode: string;
    slotName: string;
    publicationName: string;
    pluginName: string;
    tombstonesOnDelete: string;
  };
  step5: {
    topicPrefix: string;
    topicPreview: string;
  };
};

const INITIAL_CONNECTOR_FORM: ConnectorFormState = {
  step1: {
    databaseType: "postgres",
    connectorName: "postgresql-source-orders",
    taskMax: "1",
  },
  step2: {
    databaseHostname: "172.16.2.10",
    databasePort: "5432",
    databaseUsername: "cdc",
    databasePassword: "source_database_password",
    databaseName: "postgres",
    taskMax: "",
  },
  step3: {
    schemaIncludeList: "public",
    tableIncludeList: "public_orders",
    snapshotIncludeCollectionList: "public.orders",
  },
  step4: {
    snapshotMode: "",
    slotName: "orders_slot",
    publicationName: "publication",
    pluginName: "",
    tombstonesOnDelete: "true",
  },
  step5: {
    topicPrefix: "pg_orders",
    topicPreview: "pg_orders.public.orders",
  },
};

type AddConnectorModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type DatabaseConnectionStatus = "idle" | "connected";

export function AddConnectorModal({ open, onOpenChange }: AddConnectorModalProps) {
  const [step, setStep] = useState(1);
  const [databaseConnectionStatus, setDatabaseConnectionStatus] =
    useState<DatabaseConnectionStatus>("idle");
  const [showDatabasePassword, setShowDatabasePassword] = useState(false);
  const [connectorForm, setConnectorForm] = useState<ConnectorFormState>(INITIAL_CONNECTOR_FORM);
  const databaseConnectionFieldsFilled = [
    connectorForm.step2.databaseHostname,
    connectorForm.step2.databasePort,
    connectorForm.step2.databaseUsername,
    connectorForm.step2.databasePassword,
    connectorForm.step2.databaseName,
  ].every((value) => value.trim().length > 0);
  const nextDisabled = step === 2 && databaseConnectionStatus !== "connected";

  const updateStepField = <Step extends keyof ConnectorFormState>(
    stepKey: Step,
    field: keyof ConnectorFormState[Step],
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

  // Reset step when modal opens/closes
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setTimeout(() => {
        setStep(1);
        setDatabaseConnectionStatus("idle");
        setShowDatabasePassword(false);
      }, 300); // reset after animation
    }
    onOpenChange(isOpen);
  };

  const handleNext = () => setStep((p) => Math.min(5, p + 1));
  const handleBack = () => setStep((p) => Math.max(1, p - 1));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[700px]">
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
                      value: "postgres",
                      label: "PostgreSQL - Citus",
                      icon: <OptionsIcon value="PG" color="#172554" />,
                    },
                    {
                      value: "mysql",
                      label: "MySQL",
                      icon: <OptionsIcon value="MS" color="#0D9488" />,
                    },
                    {
                      value: "mariadb",
                      label: "MariaDB",
                      icon: <OptionsIcon value="MA" color="#2563EB" />,
                    },
                    {
                      value: "sqlserver",
                      label: "SQL Server",
                      icon: <OptionsIcon value="SS" color="#F54A00" />,
                    },
                    {
                      value: "oracle",
                      label: "Oracle",
                      icon: <OptionsIcon value="OR" color="#B91C1C" />,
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
                onStatusChange={setDatabaseConnectionStatus}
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

          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              <FormField
                label="Topic Prefix"
                required
                tooltip="Kafka topic name prefix that will be created by Debezium. This prefix will be combined with the schema/database and table names to form a topic for each table."
              >
                <SelectDropdown
                  value={connectorForm.step5.topicPrefix}
                  onChange={(value) => updateStepField("step5", "topicPrefix", value)}
                  placeholder="Choose topic prefix"
                  options={[
                    { value: "pg_orders", label: "pg_orders" },
                    { value: "cdc", label: "cdc" },
                    { value: "debezium", label: "debezium" },
                    { value: "custom", label: "custom" },
                  ]}
                />
              </FormField>

              <AdditionalRequirement>
                <FormField
                  label="Generated Topic Preview"
                  optional
                  tooltip="Preview of the Kafka topic name that will be formed based on the Topic Prefix, schema/database, and table. Use this to ensure the topic name is clear and unique."
                >
                  <Input
                    id="topic-preview"
                    value={connectorForm.step5.topicPreview}
                    readOnly
                    className="bg-muted/50 text-muted-foreground cursor-not-allowed"
                    placeholder="e.g pg_orders.public.orders"
                  />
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
          <Button
            className="bg-general-primary text-primary-foreground ml-auto min-w-24"
            type="submit"
            disabled={nextDisabled}
            onClick={() => {
              if (step < 5) handleNext();
              else handleOpenChange(false);
            }}
          >
            {step < 5 ? "Next" : "Create Connector"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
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
                    : stepNumber === 5
                      ? "This step sets the Kafka topic namespace that Debezium will create. The Topic Prefix combines with the database/schema and table information to form the topic name. Use the Generated Topic Preview to ensure the topic name is clear and doesn't conflict with other topics."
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
  onStatusChange,
}: {
  status: DatabaseConnectionStatus;
  canRunTest: boolean;
  onStatusChange: (status: DatabaseConnectionStatus) => void;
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
        disabled={!canRunTest}
        onClick={() => onStatusChange("connected")}
      >
        Run Test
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
              "pointer-events-none fixed z-[9999] rounded-md bg-black px-3 py-2 text-left text-sm leading-snug font-normal text-white shadow-lg",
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
