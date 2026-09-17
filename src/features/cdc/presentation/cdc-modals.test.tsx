import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { sourceHookMock, destinationHookMock, sourceState, destinationState } = vi.hoisted(() => {
  const sourceState = {
    databaseType: "",
    step: 1,
    setStep: vi.fn(),
    config: {} as Record<string, string>,
    initialConfig: {} as Record<string, string>,
    databaseConnectionStatus: "idle",
    showPreview: false,
    setShowPreview: vi.fn(),
    confirmationOpen: false,
    setConfirmationOpen: vi.fn(),
    sourceConnectorMutation: { isPending: false },
    updateSourceConnectorMutation: { isPending: false },
    profile: undefined,
    steps: [
      { key: "identity", label: "Identity" },
      { key: "connection", label: "Connection" },
      { key: "scope", label: "Scope" },
      { key: "capture", label: "Capture" },
    ],
    activeStep: { key: "identity", label: "Identity" },
    stepCompletion: [false, false, false, false],
    isFormComplete: false,
    databaseConnectionFieldsFilled: false,
    uploadSslFile: vi.fn(),
    isUploadingSslFile: false,
    databaseOptions: [
      { value: "POSTGRESQL", label: "PostgreSQL", icon: "PG", iconColor: "#172554" },
      { value: "MYSQL", label: "MySQL", icon: "MY", iconColor: "#172554" },
    ],
    hasAvailabilityConflict: false,
    publicationAvailabilityStatus: "idle",
    slotAvailabilityStatus: "idle",
    updateConfig: vi.fn(),
    selectDatabase: vi.fn(),
    reset: vi.fn(),
    runConnectionTest: vi.fn(),
    handleNext: vi.fn(),
    handleCreate: vi.fn(),
  };

  const destinationState = {
    databaseType: "POSTGRESQL",
    step: 1,
    setStep: vi.fn(),
    showPreview: false,
    setShowPreview: vi.fn(),
    confirmationOpen: false,
    setConfirmationOpen: vi.fn(),
    connectionStatus: "idle",
    kafkaConnectionStatus: "idle",
    kafkaSubmissionUnconfirmed: false,
    config: { "destination.type": "database", "source.connector.name": "" } as Record<
      string,
      string
    >,
    initialConfig: {} as Record<string, string>,
    isKafkaDestination: false,
    steps: [
      { key: "identity", label: "Identity" },
      { key: "connection", label: "Connection" },
      { key: "write", label: "Write" },
      { key: "inherited", label: "Inherited" },
    ],
    activeStep: { key: "identity", label: "Identity" },
    stepCompletion: [false, false, false, false],
    isFormComplete: false,
    sourceOptions: [{ value: "source-one", label: "source-one" }],
    sourceNode: undefined as { databaseType: string } | undefined,
    sourceTopics: [] as string[],
    sourceTables: [] as string[],
    isLoadingSourceDetails: false,
    databaseOptions: [
      { value: "POSTGRESQL", label: "PostgreSQL", icon: "PG", iconColor: "#172554" },
      { value: "MYSQL", label: "MySQL", icon: "MY", iconColor: "#172554" },
    ],
    sinkConnectorMutation: { isPending: false },
    kafkaConnectorMutation: { isPending: false, stopConfirmation: vi.fn() },
    updateSinkConnectorMutation: { isPending: false },
    updateKafkaConnectorMutation: { isPending: false },
    updateConfig: vi.fn(),
    uploadSslFile: vi.fn(),
    isUploadingSslFile: false,
    runConnectionTest: vi.fn(),
    runKafkaConnectionTest: vi.fn(),
    selectDatabase: vi.fn(),
    selectDestinationType: vi.fn(),
    reset: vi.fn(),
    handleCreate: vi.fn(),
    isKafkaConnectionComplete: false,
  };

  return {
    sourceHookMock: vi.fn(() => sourceState),
    destinationHookMock: vi.fn(() => destinationState),
    sourceState,
    destinationState,
  };
});

vi.mock("./cdc-form.hooks", () => ({
  useDatabaseAwareSourceConnectorModal: sourceHookMock,
  useDatabaseAwareDestinationConnectorModal: destinationHookMock,
}));

vi.mock("@/components/atoms/dialog", () => ({
  Dialog: ({
    open,
    onOpenChange,
    children,
  }: {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: ReactNode;
  }) =>
    open ? (
      <div role="dialog">
        <button type="button" aria-label="Close dialog" onClick={() => onOpenChange?.(false)}>
          Close
        </button>
        {children}
      </div>
    ) : null,
  DialogContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
}));

vi.mock("@/components/composite/select-dropdown", () => ({
  default: ({
    value,
    placeholder,
    options,
    onChange,
    triggerProps,
  }: {
    value?: string;
    placeholder?: ReactNode;
    options: Array<{ value: string; label: string }>;
    onChange?: (value: string) => void;
    triggerProps?: { disabled?: boolean };
  }) => (
    <select
      aria-label={typeof placeholder === "string" ? placeholder : "Select option"}
      value={value ?? ""}
      disabled={triggerProps?.disabled}
      onChange={(event) => onChange?.(event.target.value)}
    >
      <option value="">{typeof placeholder === "string" ? placeholder : "Select option"}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children?: ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipContent: () => null,
}));

vi.mock("./option-icon", () => ({
  default: ({ value }: { value: string }) => <span>{value}</span>,
}));

vi.mock("./reset-form-popover", () => ({
  ResetFormPopover: ({ onReset }: { onReset: () => void }) => (
    <button type="button" onClick={onReset}>
      Reset form
    </button>
  ),
}));

import { DatabaseAwareDestinationConnectorModal } from "./cdc-destination-modal";
import { DatabaseAwareSourceConnectorModal } from "./cdc-source-modal";

function resetSourceState() {
  sourceState.databaseType = "";
  sourceState.step = 1;
  sourceState.config = {};
  sourceState.initialConfig = {};
  sourceState.databaseConnectionStatus = "idle";
  sourceState.showPreview = false;
  sourceState.confirmationOpen = false;
  sourceState.profile = undefined;
  sourceState.activeStep = { key: "identity", label: "Identity" };
  sourceState.stepCompletion = [false, false, false, false];
  sourceState.isFormComplete = false;
  sourceState.databaseConnectionFieldsFilled = false;
  sourceState.isUploadingSslFile = false;
  sourceState.hasAvailabilityConflict = false;
  sourceState.publicationAvailabilityStatus = "idle";
  sourceState.slotAvailabilityStatus = "idle";
  sourceState.sourceConnectorMutation.isPending = false;
  sourceState.updateSourceConnectorMutation.isPending = false;
  for (const mock of [
    sourceHookMock,
    sourceState.setStep,
    sourceState.setShowPreview,
    sourceState.setConfirmationOpen,
    sourceState.updateConfig,
    sourceState.uploadSslFile,
    sourceState.selectDatabase,
    sourceState.reset,
    sourceState.runConnectionTest,
    sourceState.handleNext,
    sourceState.handleCreate,
  ]) {
    mock.mockReset();
  }
  sourceHookMock.mockReturnValue(sourceState);
}

function resetDestinationState() {
  destinationState.databaseType = "POSTGRESQL";
  destinationState.step = 1;
  destinationState.showPreview = false;
  destinationState.confirmationOpen = false;
  destinationState.connectionStatus = "idle";
  destinationState.kafkaConnectionStatus = "idle";
  destinationState.kafkaSubmissionUnconfirmed = false;
  destinationState.config = { "destination.type": "database", "source.connector.name": "" };
  destinationState.initialConfig = {};
  destinationState.isKafkaDestination = false;
  destinationState.sourceNode = undefined;
  destinationState.sourceTopics = [];
  destinationState.sourceTables = [];
  destinationState.isLoadingSourceDetails = false;
  destinationState.activeStep = { key: "identity", label: "Identity" };
  destinationState.stepCompletion = [false, false, false, false];
  destinationState.isFormComplete = false;
  destinationState.sinkConnectorMutation.isPending = false;
  destinationState.kafkaConnectorMutation.isPending = false;
  destinationState.kafkaConnectorMutation.stopConfirmation.mockReset();
  destinationState.updateSinkConnectorMutation.isPending = false;
  destinationState.updateKafkaConnectorMutation.isPending = false;
  destinationState.uploadSslFile.mockReset();
  destinationState.isUploadingSslFile = false;
  for (const mock of [
    destinationHookMock,
    destinationState.setStep,
    destinationState.setShowPreview,
    destinationState.setConfirmationOpen,
    destinationState.updateConfig,
    destinationState.runConnectionTest,
    destinationState.runKafkaConnectionTest,
    destinationState.selectDatabase,
    destinationState.selectDestinationType,
    destinationState.reset,
    destinationState.handleCreate,
  ]) {
    mock.mockReset();
  }
  destinationHookMock.mockReturnValue(destinationState);
}

describe("database-aware CDC source modal", () => {
  beforeEach(() => {
    resetSourceState();
  });

  it("connects identity inputs and database selection to the source hook", () => {
    const onOpenChange = vi.fn();
    const view = render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Create New Source" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Select source database type" }), {
      target: { value: "POSTGRESQL" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. postgres-source-orders"), {
      target: { value: "source-one" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. 1"), {
      target: { value: "1" },
    });

    expect(sourceState.selectDatabase).toHaveBeenCalledWith("POSTGRESQL");
    expect(sourceState.updateConfig).toHaveBeenCalledWith("name", "source-one");
    expect(sourceState.updateConfig).toHaveBeenCalledWith("tasks.max", "1");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    sourceState.stepCompletion = [true, false, false, false];
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(sourceState.handleNext).toHaveBeenCalledOnce();
  });

  it("runs the database test from the connection step and proceeds through preview", () => {
    const onOpenChange = vi.fn();
    sourceState.databaseType = "POSTGRESQL";
    sourceState.activeStep = { key: "connection", label: "Connection" };
    sourceState.config = {
      "database.hostname": "db.internal",
      "database.port": "5432",
      "database.user": "cdc",
      "database.password": "secret",
      "database.dbname": "orders",
    };
    sourceState.databaseConnectionFieldsFilled = true;
    const view = render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(sourceState.runConnectionTest).toHaveBeenCalledOnce();

    sourceState.showPreview = true;
    sourceState.isFormComplete = true;
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Create Now" }));
    expect(sourceState.setConfirmationOpen).toHaveBeenCalledWith(true);

    sourceState.confirmationOpen = true;
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Yes, Create Now" }));
    expect(sourceState.handleCreate).toHaveBeenCalledOnce();
  });

  it.each([
    {
      databaseType: "POSTGRESQL",
      databaseLabel: "Database Name",
      databaseKey: "database.dbname",
      databaseValue: "postgres_orders",
    },
    {
      databaseType: "MYSQL",
      databaseLabel: "Database Include List",
      databaseKey: "database.include.list",
      databaseValue: "mysql_inventory",
    },
    {
      databaseType: "MARIADB",
      databaseLabel: "Database Include List",
      databaseKey: "database.include.list",
      databaseValue: "mariadb_inventory",
    },
    {
      databaseType: "SQLSERVER",
      databaseLabel: "Database Names",
      databaseKey: "database.names",
      databaseValue: "sales_database",
    },
    {
      databaseType: "ORACLEDB",
      databaseLabel: "CDB / Database Name",
      databaseKey: "database.dbname",
      databaseValue: "oracle_cdb",
    },
  ] as const)("shows the database value in preview for $databaseType", (scenario) => {
    sourceState.databaseType = scenario.databaseType;
    sourceState.showPreview = true;
    sourceState.isFormComplete = true;
    sourceState.config = {
      name: "source-preview",
      [scenario.databaseKey]: scenario.databaseValue,
    };

    render(<DatabaseAwareSourceConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByText(scenario.databaseLabel)).toBeInTheDocument();
    expect(screen.getByText(scenario.databaseValue)).toBeInTheDocument();
  });

  it("keeps the source edit modal on Step 2 until the connection test succeeds", () => {
    const onOpenChange = vi.fn();
    sourceState.databaseType = "POSTGRESQL";
    sourceState.step = 2;
    sourceState.activeStep = { key: "connection", label: "Connection" };
    sourceState.stepCompletion = [true, false, false, false];
    const view = render(
      <DatabaseAwareSourceConnectorModal
        open
        onOpenChange={onOpenChange}
        editConnectorName="postgres-source"
      />
    );

    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    sourceState.stepCompletion = [true, true, false, false];
    view.rerender(
      <DatabaseAwareSourceConnectorModal
        open
        onOpenChange={onOpenChange}
        editConnectorName="postgres-source"
      />
    );
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("guards closing a source form with unsaved data", () => {
    const onOpenChange = vi.fn();
    sourceState.databaseType = "POSTGRESQL";
    sourceState.config = { name: "draft-source" };
    render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(screen.getByRole("heading", { name: "Keep Your Progress?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Keep Form" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(sourceState.reset).not.toHaveBeenCalled();
  });

  it("renders database-specific connection, scope, and capture steps", () => {
    const onOpenChange = vi.fn();
    const view = render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    sourceState.databaseType = "POSTGRESQL";
    sourceState.activeStep = { key: "connection", label: "Connection" };
    sourceState.databaseConnectionFieldsFilled = true;
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("5432")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("<SOURCE_DB_HOST>"), {
      target: { value: "postgres.internal" },
    });
    expect(sourceState.updateConfig).toHaveBeenCalledWith("database.hostname", "postgres.internal");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();

    sourceState.databaseConnectionStatus = "connected";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByText("Database Connected")).toBeInTheDocument();
    sourceState.databaseConnectionStatus = "failed";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(sourceState.runConnectionTest).toHaveBeenCalled();

    sourceState.databaseType = "MYSQL";
    sourceState.databaseConnectionStatus = "idle";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("inventory")).toBeInTheDocument();

    sourceState.databaseType = "MARIADB";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("mariadb_cdc")).toBeInTheDocument();

    sourceState.databaseType = "SQLSERVER";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("SalesDB")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByRole("combobox", { name: "Select value" })).toBeInTheDocument();

    sourceState.databaseType = "ORACLEDB";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("XE")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("XEPDB1")).toBeInTheDocument();

    sourceState.databaseType = "POSTGRESQL";
    sourceState.activeStep = { key: "scope", label: "Scope" };
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("Schema")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByPlaceholderText("public.orders")).toBeInTheDocument();

    sourceState.databaseType = "MYSQL";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("Schema.TableName")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getAllByPlaceholderText("Schema.TableName")).toHaveLength(2);

    sourceState.databaseType = "SQLSERVER";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByPlaceholderText("SalesDB.dbo.orders")).toBeInTheDocument();

    sourceState.databaseType = "ORACLEDB";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByPlaceholderText("SOURCE_CDC.ORDERS")).toBeInTheDocument();

    sourceState.databaseType = "POSTGRESQL";
    sourceState.activeStep = { key: "capture", label: "Capture" };
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Select snapshot mode" }), {
      target: { value: "initial" },
    });
    expect(sourceState.updateConfig).toHaveBeenCalledWith("snapshot.mode", "initial");
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByRole("combobox", { name: "Select plugin" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Select publication autocreate mode" })
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Select publication autocreate mode" }), {
      target: { value: "disabled" },
    });
    expect(sourceState.updateConfig).toHaveBeenCalledWith(
      "publication.autocreate.mode",
      "disabled"
    );

    sourceState.databaseType = "MYSQL";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByRole("combobox", { name: "Select value" })).toBeInTheDocument();

    sourceState.databaseType = "SQLSERVER";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("combobox", { name: "Select value" })).toBeInTheDocument();

    sourceState.databaseType = "ORACLEDB";
    view.rerender(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Additional fields" }));
    expect(screen.getByRole("combobox", { name: "Select handling mode" })).toBeInTheDocument();
  });

  it("renders PostgreSQL source SSL controls and uploads certificate paths", async () => {
    const onOpenChange = vi.fn();
    sourceState.databaseType = "POSTGRESQL";
    sourceState.activeStep = { key: "connection", label: "Connection" };
    sourceState.config = {
      "database.sslmode": "prefer",
      "database.sslrootcert": "/data/ssl/db/postgresql-ssl/ca.crt",
    };
    sourceState.databaseConnectionFieldsFilled = true;
    sourceState.uploadSslFile.mockResolvedValue("/data/ssl/db/postgresql-ssl/uploaded-client.crt");

    render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("switch", { name: "Use SSL" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("switch", { name: "Use SSL" }));
    expect(sourceState.updateConfig).toHaveBeenCalledWith("database.sslmode", "disable");

    const sslFile = new File(["client certificate"], "client.crt", {
      type: "application/x-x509-user-cert",
    });
    fireEvent.change(screen.getByLabelText("Upload SSL Client Certificate upload input"), {
      target: { files: [sslFile] },
    });

    await waitFor(() => {
      expect(sourceState.uploadSslFile).toHaveBeenCalledWith(
        sslFile,
        "sslCert",
        expect.any(AbortSignal)
      );
    });
  });

  it("shows availability feedback for PostgreSQL publication and slot names", () => {
    const onOpenChange = vi.fn();
    sourceState.databaseType = "POSTGRESQL";
    sourceState.step = 4;
    sourceState.activeStep = { key: "capture", label: "Capture" };
    sourceState.stepCompletion = [true, true, true, true];
    sourceState.config = {
      "publication.name": "dbz_publication",
      "slot.name": "cdc_slot_order",
    };
    sourceState.hasAvailabilityConflict = true;
    sourceState.publicationAvailabilityStatus = "unavailable";
    sourceState.slotAvailabilityStatus = "available";

    render(<DatabaseAwareSourceConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.getByText("Publication name is already in use")).toBeInTheDocument();
    expect(screen.getByText("Slot name is safe to use")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview" })).toBeDisabled();
  });
});

describe("database-aware CDC destination modal", () => {
  beforeEach(() => {
    resetDestinationState();
  });

  it("connects source, destination type, database type, and name fields to the hook", () => {
    const onOpenChange = vi.fn();
    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Create New Destination" })).toBeInTheDocument();
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(screen.getByRole("combobox", { name: "Select source connector" }), {
      target: { value: "source-one" },
    });
    fireEvent.change(selects[1], { target: { value: "kafka" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Select destination database type" }), {
      target: { value: "MYSQL" },
    });
    fireEvent.change(screen.getByPlaceholderText("postgres-citus-dest-orders"), {
      target: { value: "sink-one" },
    });

    expect(destinationState.updateConfig).toHaveBeenCalledWith(
      "source.connector.name",
      "source-one"
    );
    expect(destinationState.selectDestinationType).toHaveBeenCalledWith("kafka");
    expect(destinationState.selectDatabase).toHaveBeenCalledWith("MYSQL");
    expect(destinationState.updateConfig).toHaveBeenCalledWith("name", "sink-one");
  });

  it("runs a destination database test and confirms a previewed connector", () => {
    const onOpenChange = vi.fn();
    destinationState.databaseType = "POSTGRESQL";
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "database.host": "db.internal",
      "database.port": "5432",
      "database.name": "warehouse",
      "connection.username": "sink",
      "connection.password": "secret",
    };
    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(destinationState.runConnectionTest).toHaveBeenCalledOnce();

    destinationState.showPreview = true;
    destinationState.isFormComplete = true;
    destinationState.config = {
      ...destinationState.config,
      name: "sink-one",
      topics: "source-one.public.orders",
      "table.name.format": "orders",
      "primary.key.fields": "id",
      "insert.mode": "upsert",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Create Now" }));
    expect(destinationState.setConfirmationOpen).toHaveBeenCalledWith(true);

    destinationState.confirmationOpen = true;
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Yes, Create Now" }));
    expect(destinationState.handleCreate).toHaveBeenCalledOnce();
  });

  it("keeps the destination edit modal on Step 2 until the connection test succeeds", () => {
    const onOpenChange = vi.fn();
    destinationState.databaseType = "POSTGRESQL";
    destinationState.step = 2;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.stepCompletion = [true, false, false, false];
    const view = render(
      <DatabaseAwareDestinationConnectorModal
        open
        onOpenChange={onOpenChange}
        editConnectorName="postgres-sink"
      />
    );

    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    destinationState.stepCompletion = [true, true, false, false];
    view.rerender(
      <DatabaseAwareDestinationConnectorModal
        open
        onOpenChange={onOpenChange}
        editConnectorName="postgres-sink"
      />
    );
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("renders independent SSL uploads for a PostgreSQL destination", () => {
    const onOpenChange = vi.fn();
    destinationState.databaseType = "POSTGRESQL";
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "database.host": "db.internal",
      "database.port": "5432",
      "database.name": "warehouse",
      "connection.username": "sink",
      "connection.password": "secret",
      ssl: "false",
      sslMode: "prefer",
    };
    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );

    expect(screen.getByRole("switch", { name: "Use SSL" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    fireEvent.click(screen.getByRole("switch", { name: "Use SSL" }));
    expect(destinationState.updateConfig).toHaveBeenCalledWith("ssl", "true");

    Object.assign(destinationState.config, {
      ssl: "true",
      sslRootCert: "/data/ssl/db/postgresql-ssl/ca.crt",
      sslCert: "/data/ssl/db/postgresql-ssl/client.crt",
      sslKey: "/data/ssl/db/postgresql-ssl/client-key.pem",
    });
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    expect(
      Array.from((screen.getByDisplayValue("prefer") as HTMLSelectElement).options).map(
        (option) => option.value
      )
    ).toEqual(["", "disable", "allow", "prefer", "require", "verify-ca", "verify-full"]);

    expect(screen.getByPlaceholderText("/data/ssl/db/postgresql-ssl/ca.crt")).toHaveAttribute(
      "readonly"
    );
    expect(screen.getByPlaceholderText("/data/ssl/db/postgresql-ssl/client.crt")).toHaveAttribute(
      "readonly"
    );
    expect(
      screen.getByPlaceholderText("/data/ssl/db/postgresql-ssl/client-key.pem")
    ).toHaveAttribute("readonly");
    expect(
      screen.getByLabelText("Upload SSL Root Certificate upload input").closest("label")
    ).toHaveTextContent("(Optional)");
    expect(
      screen.getByPlaceholderText("/data/ssl/db/postgresql-ssl/ca.crt").closest("label")
    ).toHaveTextContent("(Optional)");

    const sslFile = new File(["root certificate"], "ca.crt", {
      type: "application/x-x509-ca-cert",
    });
    destinationState.uploadSslFile.mockResolvedValueOnce(
      "/data/ssl/db/postgresql-ssl/uploaded-ca.crt"
    );
    fireEvent.change(screen.getByLabelText("Upload SSL Root Certificate upload input"), {
      target: { files: [sslFile] },
    });
    expect(destinationState.uploadSslFile).toHaveBeenCalledWith(
      sslFile,
      "sslRootCert",
      "POSTGRESQL",
      "sslRootCert",
      expect.any(AbortSignal)
    );
  });

  it("covers Kafka, ClickHouse, and database destination steps", () => {
    const onOpenChange = vi.fn();
    destinationState.sourceNode = { databaseType: "PostgreSQL" };
    destinationState.sourceTopics = ["source-one.public.orders"];
    destinationState.sourceTables = ["public.orders"];
    destinationState.config = {
      "destination.type": "kafka",
      "source.connector.name": "source-one",
      topics: "source-one.public.orders",
    };
    destinationState.isKafkaDestination = true;
    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );

    expect(screen.getByDisplayValue("PostgreSQL")).toBeInTheDocument();
    expect(screen.getByDisplayValue("public.orders")).toBeInTheDocument();
    expect(screen.getByDisplayValue("source-one.public.orders")).toBeInTheDocument();
    const kafkaIdentitySelects = screen.getAllByRole("combobox");
    fireEvent.change(kafkaIdentitySelects[1], { target: { value: "database" } });
    expect(destinationState.selectDestinationType).toHaveBeenCalledWith("database");

    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.kafkaConnectionStatus = "failed";
    destinationState.isKafkaConnectionComplete = true;
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByText("Configured Kafka Service Test Failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry Service Test" }));
    expect(destinationState.runKafkaConnectionTest).toHaveBeenCalled();

    destinationState.kafkaConnectionStatus = "testing";
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("button", { name: "Testing..." })).toBeDisabled();
    destinationState.kafkaConnectionStatus = "connected";
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByText("Configured Kafka Service Reachable")).toBeInTheDocument();

    destinationState.activeStep = { key: "write", label: "Write" };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(
      screen.getAllByPlaceholderText("org.apache.kafka.connect.json.JsonConverter")
    ).toHaveLength(2);

    destinationState.isKafkaDestination = false;
    destinationState.databaseType = "CLICKHOUSE";
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.connectionStatus = "failed";
    destinationState.config = {
      hostname: "clickhouse.internal",
      port: "8123",
      database: "cdc",
      username: "sink",
      password: "secret",
      ssl: "false",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("clickhouse_cdc")).toBeInTheDocument();
    const sslToggle = screen.getByRole("switch", { name: "Use SSL" });
    expect(sslToggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(sslToggle);
    expect(destinationState.updateConfig).toHaveBeenCalledWith("ssl", "true");

    Object.assign(destinationState.config, {
      ssl: "true",
      sslMode: "STRICT",
      sslRootCert: "/data/ssl/db/clickhouse-ssl/ca.crt",
      sslCert: "/data/ssl/db/clickhouse-ssl/client.crt",
      sslKey: "/data/ssl/db/clickhouse-ssl/client-key.pem",
    });
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.change(screen.getByDisplayValue("Strict"), {
      target: { value: "NONE" },
    });
    expect(destinationState.updateConfig).toHaveBeenCalledWith("sslMode", "NONE");
    expect(screen.getByPlaceholderText("/data/ssl/db/clickhouse-ssl/ca.crt")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("/data/ssl/db/clickhouse-ssl/client.crt")).toHaveAttribute(
      "readonly"
    );
    expect(
      screen.getByLabelText("Upload SSL Root Certificate upload input").closest("label")
    ).toHaveTextContent("(Optional)");
    const sslUploads = [
      {
        label: "Upload SSL Root Certificate",
        field: "sslRootCert",
        file: new File(["root certificate"], "ca.crt", {
          type: "application/x-x509-ca-cert",
        }),
      },
      {
        label: "Upload SSL Client Certificate",
        field: "sslCert",
        file: new File(["client certificate"], "client.crt", {
          type: "application/x-x509-user-cert",
        }),
      },
      {
        label: "Upload SSL Client Key",
        field: "sslKey",
        file: new File(["client key"], "client-key.pem", {
          type: "application/x-pem-file",
        }),
      },
    ] as const;
    for (const upload of sslUploads) {
      destinationState.uploadSslFile.mockResolvedValueOnce(
        `/data/ssl/db/clickhouse-ssl/${upload.file.name}`
      );
      fireEvent.change(screen.getByLabelText(`${upload.label} upload input`), {
        target: { files: [upload.file] },
      });
      expect(destinationState.uploadSslFile).toHaveBeenCalledWith(
        upload.file,
        upload.field,
        "CLICKHOUSE",
        upload.field,
        expect.any(AbortSignal)
      );
    }
    const uploadCallCount = destinationState.uploadSslFile.mock.calls.length;
    const unsupportedSslFile = new File(["not a certificate"], "certificate.txt", {
      type: "text/plain",
    });
    fireEvent.change(screen.getByLabelText("Upload SSL Root Certificate upload input"), {
      target: { files: [unsupportedSslFile] },
    });
    expect(destinationState.uploadSslFile).toHaveBeenCalledTimes(uploadCallCount);
    expect(screen.getByRole("alert")).toHaveTextContent("Unsupported SSL file format");
    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(destinationState.runConnectionTest).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();

    destinationState.activeStep = { key: "write", label: "Write" };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    fireEvent.change(screen.getByPlaceholderText("orders_sink"), {
      target: { value: "orders_archive" },
    });
    expect(destinationState.updateConfig).toHaveBeenCalledWith(
      "clickhouse.target.table",
      "orders_archive"
    );
    expect(screen.queryByPlaceholderText("id")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    destinationState.activeStep = { key: "inherited", label: "Inherited" };
    destinationState.sourceTopics = ["source-one.public.orders"];
    destinationState.sourceTables = ["public.orders"];
    destinationState.isLoadingSourceDetails = false;
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByDisplayValue("public.orders")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Select source topic" }), {
      target: { value: "source-one.public.orders" },
    });
    expect(destinationState.updateConfig).toHaveBeenCalledWith(
      "topics",
      "source-one.public.orders"
    );

    destinationState.databaseType = "POSTGRESQL";
    destinationState.activeStep = { key: "write", label: "Write" };
    destinationState.config = {
      "table.name.format": "orders_sink",
      "insert.mode": "upsert",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByText("Primary Key Fields").closest("label")).toHaveTextContent("(Optional)");

    destinationState.databaseType = "MYSQL";
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.connectionStatus = "connected";
    destinationState.config = {};
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("3306")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("cdc_sink")).toBeInTheDocument();

    destinationState.databaseType = "MARIADB";
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("mariadb_sink")).toBeInTheDocument();

    destinationState.databaseType = "SQLSERVER";
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("1433")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("TargetDB")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("dbo")).toBeInTheDocument();

    destinationState.databaseType = "ORACLEDB";
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByPlaceholderText("1521")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("XEPDB1")).toBeInTheDocument();
  });

  it("uploads Kafka truststore and client keystore files", async () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "SASL_SSL",
      "ui.use_mtls": "true",
      "target.cluster.ssl.truststore.type": "JKS",
      "target.cluster.ssl.keystore.type": "JKS",
    };

    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    expect(
      screen.getByPlaceholderText("/etc/kafka/secrets/kafka.client.truststore.jks")
    ).toHaveAttribute("readonly");
    expect(
      screen.getByPlaceholderText("/etc/kafka/secrets/kafka.client.keystore.jks")
    ).toHaveAttribute("readonly");

    const truststoreFile = new File(["truststore"], "kafka.truststore.jks", {
      type: "application/octet-stream",
    });
    destinationState.uploadSslFile.mockResolvedValueOnce(
      "/data/ssl/kafka-target/kafka.truststore.jks"
    );
    fireEvent.change(screen.getByLabelText("Upload SSL Truststore upload input"), {
      target: { files: [truststoreFile] },
    });
    await waitFor(() => {
      expect(destinationState.uploadSslFile).toHaveBeenCalledWith(
        truststoreFile,
        "sslRootCert",
        "KAFKA_TARGET",
        "target.cluster.ssl.truststore.location",
        expect.any(AbortSignal)
      );
    });

    const keystoreFile = new File(["keystore"], "kafka.keystore.jks", {
      type: "application/octet-stream",
    });
    destinationState.uploadSslFile.mockResolvedValueOnce(
      "/data/ssl/kafka-target/kafka.keystore.jks"
    );
    fireEvent.change(screen.getByLabelText("Upload SSL Client Keystore upload input"), {
      target: { files: [keystoreFile] },
    });
    await waitFor(() => {
      expect(destinationState.uploadSslFile).toHaveBeenCalledWith(
        keystoreFile,
        "sslCert",
        "KAFKA_TARGET",
        "target.cluster.ssl.keystore.location",
        expect.any(AbortSignal)
      );
    });
  });

  it("toggles Kafka SSL to plaintext and restores the previous SSL mode", () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "SASL_SSL",
    };

    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );

    const sslToggle = screen.getByRole("switch", { name: "Use SSL" });
    expect(sslToggle).toHaveAttribute("aria-checked", "true");

    const enabledSecurityModeSelect = screen.getAllByRole("combobox")[0];
    fireEvent.click(enabledSecurityModeSelect);
    expect(screen.getByRole("option", { name: "PLAINTEXT" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "SSL" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "SASL_PLAINTEXT" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "SASL_SSL" })).toBeInTheDocument();
    fireEvent.click(enabledSecurityModeSelect);

    fireEvent.click(sslToggle);
    expect(destinationState.updateConfig).toHaveBeenLastCalledWith(
      "target.cluster.security.protocol",
      "PLAINTEXT"
    );

    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "PLAINTEXT",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    const securityModeSelect = screen.getAllByRole("combobox")[0];
    fireEvent.click(securityModeSelect);
    expect(screen.getByRole("option", { name: "PLAINTEXT" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "SSL" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "SASL_PLAINTEXT" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "SASL_SSL" })).not.toBeInTheDocument();

    expect(screen.getByRole("switch", { name: "Use SSL" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    fireEvent.click(screen.getByRole("switch", { name: "Use SSL" }));
    expect(destinationState.updateConfig).toHaveBeenLastCalledWith(
      "target.cluster.security.protocol",
      "SASL_SSL"
    );
  });

  it("defaults Kafka mTLS to true when SSL is enabled without a saved value", () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "SASL_SSL",
    };

    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.getByText("True")).toBeInTheDocument();
    expect(screen.getByLabelText("Upload SSL Client Keystore upload input")).toBeInTheDocument();
  });

  it("keeps SASL_PLAINTEXT distinct from PLAINTEXT", () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "SASL_SSL",
    };

    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );
    const securityModeSelect = screen.getAllByRole("combobox")[0];

    fireEvent.change(securityModeSelect, { target: { value: "SASL_PLAINTEXT" } });
    expect(destinationState.updateConfig).toHaveBeenLastCalledWith(
      "target.cluster.security.protocol",
      "SASL_PLAINTEXT"
    );

    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.security.protocol": "SASL_PLAINTEXT",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);
    expect(screen.getByText("SASL_PLAINTEXT")).toBeInTheDocument();
  });

  it("explains the required Kafka bootstrap server format when it is invalid", () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.activeStep = { key: "connection", label: "Connection" };
    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.bootstrap.servers": "kafka1",
    };

    const view = render(
      <DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use host:port format and separate multiple brokers with commas"
    );

    destinationState.config = {
      "destination.type": "kafka",
      "target.cluster.bootstrap.servers": "kafka1:9092,kafka2:9092",
    };
    view.rerender(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears a destination form when closing with unsaved data", () => {
    const onOpenChange = vi.fn();
    destinationState.config = { "destination.type": "database", name: "draft-sink" };
    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(screen.getByRole("heading", { name: "Keep Your Progress?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear Form" }));

    expect(destinationState.reset).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("warns that closing a pending Kafka create only stops confirmation", () => {
    const onOpenChange = vi.fn();
    destinationState.isKafkaDestination = true;
    destinationState.config = { "destination.type": "kafka" };
    destinationState.initialConfig = { ...destinationState.config };
    destinationState.kafkaConnectorMutation.isPending = true;
    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(
      screen.getByRole("heading", { name: "Stop Waiting for Confirmation?" })
    ).toBeInTheDocument();
    expect(screen.getByText(/may already have been accepted/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keep Waiting" }));
    expect(destinationState.kafkaConnectorMutation.stopConfirmation).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    fireEvent.click(screen.getByRole("button", { name: "Stop Waiting & Close" }));
    expect(destinationState.kafkaConnectorMutation.stopConfirmation).toHaveBeenCalledOnce();
    expect(destinationState.reset).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows an unconfirmed Kafka submission without offering immediate resubmission", () => {
    destinationState.isKafkaDestination = true;
    destinationState.kafkaSubmissionUnconfirmed = true;
    destinationState.step = destinationState.steps.length;
    destinationState.activeStep = { key: "inherited", label: "Inherited" };
    destinationState.stepCompletion = [true, true, true, true];
    render(<DatabaseAwareDestinationConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Check the connector list");
    expect(screen.getByRole("button", { name: "Preview" })).toBeDisabled();
  });
});
