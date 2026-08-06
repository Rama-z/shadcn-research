import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  sourceHookMock,
  destinationHookMock,
  toastErrorMock,
  toastSuccessMock,
  sourceState,
  destinationState,
} = vi.hoisted(() => {
  const sourceState = {
    step: 1,
    showPreview: false,
    setShowPreview: vi.fn(),
    confirmationOpen: false,
    setConfirmationOpen: vi.fn(),
    databaseConnectionStatus: "idle",
    showDatabasePassword: false,
    setShowDatabasePassword: vi.fn(),
    connectorForm: {
      step1: { databaseType: "POSTGRESQL", connectorName: "source-one", taskMax: "1" },
      step2: {
        databaseHostname: "db.internal",
        databasePort: "5432",
        databaseUsername: "cdc",
        databasePassword: "secret",
        databaseName: "orders",
        taskMax: "1",
      },
      step3: {
        schemaIncludeList: "public",
        tableIncludeList: "public.orders",
        snapshotIncludeCollectionList: "public.orders",
      },
      step4: {
        snapshotMode: "initial",
        slotName: "orders_slot",
        publicationName: "publication",
        pluginName: "pgoutput",
        tombstonesOnDelete: "true",
      },
    },
    sourceConnectorMutation: { isPending: false },
    databaseConnectionFieldsFilled: true,
    nextDisabled: false,
    updateStepField: vi.fn(),
    resetForm: vi.fn(),
    handleOpenChange: vi.fn(),
    handleNext: vi.fn(),
    handleBack: vi.fn(),
    handleRunConnectionTest: vi.fn(),
    handleCreateNow: vi.fn(),
  };

  const destinationState = {
    step: 1,
    showPreview: false,
    setShowPreview: vi.fn(),
    confirmationOpen: false,
    setConfirmationOpen: vi.fn(),
    databaseConnectionStatus: "idle",
    setDatabaseConnectionStatus: vi.fn(),
    kafkaConnectionStatus: "idle",
    setKafkaConnectionStatus: vi.fn(),
    form: {
      sourceName: "source-one",
      destinationType: "database",
      databaseType: "POSTGRESQL",
      destinationConnectorName: "sink-one",
      taskMax: "1",
      destinationDatabaseHost: "db.internal",
      destinationDatabasePort: "5432",
      destinationDatabaseName: "warehouse",
      destinationDatabaseUsername: "sink",
      destinationDatabasePassword: "secret",
      destinationDatabaseSchema: "public",
      databaseTargetTableName: "orders",
      databasePrimaryKeyFields: "id",
      databaseInsertMode: "upsert",
      databaseSchemaEvolution: "none",
      databasePrimaryKeyMode: "record_key",
      databaseDeleteEnabled: "true",
      databaseBatchSize: "300",
      databaseDestinationTransformMode: "io.debezium.transforms.ExtractNewRecordState",
      databaseDeleteTombstoneHandling: "drop",
      databaseKeyConverter: "org.apache.kafka.connect.json.JsonConverter",
      databaseConverter: "org.apache.kafka.connect.json.JsonConverter",
      sourceConnectorName: "source-one",
      sourceDbType: "POSTGRESQL",
      sourceTableCollection: "public.orders",
      sourceTopic: "source-one.public.orders",
      kafkaDestinationTargetName: "destination",
      kafkaConnectorName: "mirror-one",
      kafkaTargetClusterAlias: "target",
      kafkaBootstrapServers: "kafka:9092",
      kafkaConnectHost: "connect",
      kafkaConnectPort: "8083",
      kafkaTaskMax: "1",
      kafkaReplicationPolicyClass: "IdentityReplicationPolicy",
      kafkaEmitHeartbeatsEnabled: "true",
      kafkaRefreshTopicEnabled: "true",
      kafkaRefreshTopicsInterval: "60",
      kafkaSyncTopicConfigsEnabled: "true",
      kafkaSyncTopicAclsEnabled: "false",
      kafkaErrorLogEnable: "true",
      kafkaErrorTolerance: "none",
      kafkaRawAdvancedConfig: "",
      kafkaOutputFormat: "json",
      kafkaKeyConverter: "org.apache.kafka.connect.json.JsonConverter",
      kafkaValueConverter: "org.apache.kafka.connect.json.JsonConverter",
      kafkaValueConverterSchemaEnable: "false",
      kafkaSecurityMode: "plaintext",
      kafkaSaslMechanism: "plain",
      kafkaSaslUsername: "",
      kafkaSaslPassword: "",
      kafkaSaslJaasConfig: "",
      kafkaSslTruststoreLocation: "",
      kafkaSslTruststoreType: "",
      kafkaUseClientCertificate: "false",
      kafkaSslKeystoreLocation: "",
      kafkaSslKeystorePassword: "",
      kafkaSslKeyPassword: "",
      kafkaSslEndpointIdentificationAlgorithm: "",
    },
    sinkConnectorMutation: { isPending: false },
    kafkaConnectorMutation: { isPending: false },
    steps: [
      "Connector\nIdentity",
      "Database\nConnection",
      "Target Table &\nWrite Behaviour",
      "Source / Kafka\nInherited",
    ],
    sourceOptions: [{ value: "source-one", label: "source-one" }],
    sourceTableOptions: [{ value: "public.orders", label: "public.orders" }],
    sourceTopicOptions: [{ value: "source-one.public.orders", label: "source-one.public.orders" }],
    isLoadingSourceDetails: false,
    databaseConnectionFieldsFilled: true,
    kafkaConnectionFieldsFilled: true,
    nextDisabled: false,
    updateField: vi.fn(),
    handleSourceNameChange: vi.fn(),
    handleDestinationTypeChange: vi.fn(),
    resetForm: vi.fn(),
    handleOpenChange: vi.fn(),
    handleNext: vi.fn(),
    handleBack: vi.fn(),
    handleRunDatabaseConnectionTest: vi.fn(),
    handleCreateNow: vi.fn(),
    primaryButtonLabel: "Next",
  };

  return {
    sourceHookMock: vi.fn(() => sourceState),
    destinationHookMock: vi.fn(() => destinationState),
    toastErrorMock: vi.fn(),
    toastSuccessMock: vi.fn(),
    sourceState,
    destinationState,
  };
});

vi.mock("../cdc.hooks", () => ({
  useAddConnectorModal: sourceHookMock,
  useAddDestinationConnectorModal: destinationHookMock,
}));

vi.mock("sonner", () => ({
  toast: {
    error: toastErrorMock,
    success: toastSuccessMock,
  },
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
        <button type="button" onClick={() => onOpenChange?.(false)}>
          Close dialog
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

vi.mock("./option-icon", () => ({
  default: ({ value }: { value: string }) => <span>{value}</span>,
}));

vi.mock("./reset-form-popover", () => ({
  ResetFormPopover: ({ onReset }: { onReset: () => void }) => (
    <button type="button" onClick={onReset}>
      Reset
    </button>
  ),
}));

import { AddConnectorModal } from "./add-connector-modal";
import { AddDestinationConnectorModal } from "./add-destination-connector-modal";

function resetSourceState() {
  sourceState.step = 1;
  sourceState.showPreview = false;
  sourceState.confirmationOpen = false;
  sourceState.databaseConnectionStatus = "idle";
  sourceState.showDatabasePassword = false;
  sourceState.databaseConnectionFieldsFilled = true;
  sourceState.nextDisabled = false;
  sourceState.sourceConnectorMutation.isPending = false;
  for (const mock of [
    sourceHookMock,
    sourceState.setShowPreview,
    sourceState.setConfirmationOpen,
    sourceState.setShowDatabasePassword,
    sourceState.updateStepField,
    sourceState.resetForm,
    sourceState.handleOpenChange,
    sourceState.handleNext,
    sourceState.handleBack,
    sourceState.handleRunConnectionTest,
    sourceState.handleCreateNow,
  ]) {
    mock.mockReset();
  }
  sourceHookMock.mockReturnValue(sourceState);
}

function resetDestinationState() {
  destinationState.step = 1;
  destinationState.showPreview = false;
  destinationState.confirmationOpen = false;
  destinationState.databaseConnectionStatus = "idle";
  destinationState.kafkaConnectionStatus = "idle";
  destinationState.nextDisabled = false;
  destinationState.sinkConnectorMutation.isPending = false;
  destinationState.kafkaConnectorMutation.isPending = false;
  destinationState.form.destinationType = "database";
  destinationState.steps = [
    "Connector\nIdentity",
    "Database\nConnection",
    "Target Table &\nWrite Behaviour",
    "Source / Kafka\nInherited",
  ];
  for (const mock of [
    destinationHookMock,
    destinationState.setShowPreview,
    destinationState.setConfirmationOpen,
    destinationState.setDatabaseConnectionStatus,
    destinationState.setKafkaConnectionStatus,
    destinationState.updateField,
    destinationState.handleSourceNameChange,
    destinationState.handleDestinationTypeChange,
    destinationState.resetForm,
    destinationState.handleOpenChange,
    destinationState.handleNext,
    destinationState.handleBack,
    destinationState.handleRunDatabaseConnectionTest,
    destinationState.handleCreateNow,
  ]) {
    mock.mockReset();
  }
  destinationHookMock.mockReturnValue(destinationState);
}

beforeEach(() => {
  resetSourceState();
  resetDestinationState();
  toastErrorMock.mockReset();
  toastSuccessMock.mockReset();
});

describe("AddConnectorModal", () => {
  it("connects identity fields, navigation, reset, and expandable requirements", () => {
    render(<AddConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Create New Source" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Select connector type" }), {
      target: { value: "MYSQL" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. postgres-flat-1"), {
      target: { value: "mysql-source" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. 1"), { target: { value: "2" } });

    expect(sourceState.updateStepField).toHaveBeenCalledWith("step1", "databaseType", "MYSQL");
    expect(sourceState.updateStepField).toHaveBeenCalledWith(
      "step1",
      "connectorName",
      "mysql-source"
    );
    expect(sourceState.updateStepField).toHaveBeenCalledWith("step1", "taskMax", "2");

    fireEvent.click(screen.getByRole("button", { name: "Collapse additional requirement" }));
    expect(
      screen.getByRole("button", { name: "Expand additional requirement" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand additional requirement" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(sourceState.handleNext).toHaveBeenCalledOnce();
    expect(sourceState.resetForm).toHaveBeenCalledOnce();
  });

  it("renders connection states, password visibility, and back navigation", () => {
    sourceState.step = 2;
    sourceState.databaseConnectionStatus = "testing";
    sourceState.nextDisabled = true;
    const view = render(<AddConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Testing..." })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(sourceState.setShowDatabasePassword).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(sourceState.handleBack).toHaveBeenCalledOnce();

    sourceState.databaseConnectionStatus = "failed";
    sourceState.nextDisabled = false;
    view.rerender(<AddConnectorModal open onOpenChange={vi.fn()} />);
    expect(view.container).toHaveTextContent("Database Connection Failed");
    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(sourceState.handleRunConnectionTest).toHaveBeenCalledOnce();

    sourceState.databaseConnectionStatus = "connected";
    view.rerender(<AddConnectorModal open onOpenChange={vi.fn()} />);
    expect(screen.getByText("Database Connected")).toBeInTheDocument();
  });

  it("shows the source preview and confirmation before creation", () => {
    sourceState.showPreview = true;
    const view = render(<AddConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Preview" })).toBeInTheDocument();
    expect(screen.getByText("source-one")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create Now" }));
    expect(sourceState.setConfirmationOpen).toHaveBeenCalledWith(true);

    sourceState.confirmationOpen = true;
    view.rerender(<AddConnectorModal open onOpenChange={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Ready to Create?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yes, Create Now" }));
    expect(sourceState.handleCreateNow).toHaveBeenCalledOnce();
  });

  it("connects capture fields and tombstone selection to the hook", () => {
    sourceState.step = 4;
    render(<AddConnectorModal open onOpenChange={vi.fn()} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Choose snapshot mode" }), {
      target: { value: "never" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g publication"), {
      target: { value: "cdc_publication" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "False" }));

    expect(sourceState.updateStepField).toHaveBeenCalledWith("step4", "snapshotMode", "never");
    expect(sourceState.updateStepField).toHaveBeenCalledWith(
      "step4",
      "publicationName",
      "cdc_publication"
    );
    expect(sourceState.updateStepField).toHaveBeenCalledWith(
      "step4",
      "tombstonesOnDelete",
      "false"
    );
  });
});

describe("AddDestinationConnectorModal", () => {
  it("connects database identity fields and destination type selection", () => {
    render(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Create New Destination" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Choose source name" }), {
      target: { value: "source-one" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "kafka" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Choose database type" }), {
      target: { value: "MYSQL" },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g postgres-destination-orders"), {
      target: { value: "mysql-sink" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(destinationState.handleSourceNameChange).toHaveBeenCalledWith("source-one");
    expect(destinationState.handleDestinationTypeChange).toHaveBeenCalledWith("kafka");
    expect(destinationState.updateField).toHaveBeenCalledWith("databaseType", "MYSQL");
    expect(destinationState.updateField).toHaveBeenCalledWith(
      "destinationConnectorName",
      "mysql-sink"
    );
    expect(destinationState.handleNext).toHaveBeenCalledOnce();
  });

  it("renders database connection status and password controls", () => {
    destinationState.step = 2;
    destinationState.databaseConnectionStatus = "failed";
    const view = render(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByText("Database Not Connected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry Test" }));
    expect(destinationState.handleRunDatabaseConnectionTest).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));

    destinationState.databaseConnectionStatus = "connected";
    view.rerender(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    expect(view.container).toHaveTextContent("Database Connected");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(destinationState.handleNext).toHaveBeenCalledOnce();
  });

  it("shows a database preview and confirms creation", () => {
    destinationState.showPreview = true;
    const view = render(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Preview" })).toBeInTheDocument();
    expect(screen.getByText("sink-one")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create Now" }));
    expect(destinationState.setConfirmationOpen).toHaveBeenCalledWith(true);

    destinationState.confirmationOpen = true;
    view.rerender(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Yes, Create Now" }));
    expect(destinationState.handleCreateNow).toHaveBeenCalledOnce();
  });

  it("supports the Kafka destination flow and Kafka connection states", () => {
    const view = render(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("radio", { name: "kafka" }));
    expect(destinationState.handleDestinationTypeChange).toHaveBeenCalledWith("kafka");

    destinationState.form.destinationType = "kafka";
    destinationState.steps = [
      "Source\nContext",
      "Kafka\nConnection",
      "Output Format\n& Transform",
      "Kafka Destination\nSecurity",
    ];
    view.rerender(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Choose source name" }), {
      target: { value: "source-one" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "e.g mysql.inventory.employees" }), {
      target: { value: "mysql.inventory.orders" },
    });
    expect(destinationState.handleSourceNameChange).toHaveBeenCalledWith("source-one");
    expect(destinationState.updateField).toHaveBeenCalledWith(
      "sourceTopic",
      "mysql.inventory.orders"
    );

    destinationState.step = 2;
    destinationState.kafkaConnectionStatus = "idle";
    view.rerender(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Run Test" }));
    expect(destinationState.setKafkaConnectionStatus).toHaveBeenCalledWith("failed");

    destinationState.kafkaConnectionStatus = "failed";
    view.rerender(<AddDestinationConnectorModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry Test" }));
    expect(destinationState.setKafkaConnectionStatus).toHaveBeenCalledWith("connected");
  });
});
