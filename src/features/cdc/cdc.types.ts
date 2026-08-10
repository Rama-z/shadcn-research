import type { TCdcConnectorData } from "@/types";

export type TConnectorFormState = {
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
};

export type TAddConnectorModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type TDatabaseConnectionStatus = "idle" | "testing" | "connected" | "failed";

export type TCdcAvailabilityStatus = "idle" | "checking" | "available" | "unavailable" | "error";

export type DestinationType = "" | "database" | "kafka";

export type DestinationFormState = {
  sourceName: string;
  destinationType: DestinationType;
  databaseType: string;
  destinationConnectorName: string;
  taskMax: string;
  destinationDatabaseHost: string;
  destinationDatabasePort: string;
  destinationDatabaseName: string;
  destinationDatabaseUsername: string;
  destinationDatabasePassword: string;
  destinationDatabaseSchema: string;
  databaseTargetTableName: string;
  databasePrimaryKeyFields: string;
  databaseInsertMode: string;
  databaseSchemaEvolution: string;
  databasePrimaryKeyMode: string;
  databaseDeleteEnabled: string;
  databaseBatchSize: string;
  databaseDestinationTransformMode: string;
  databaseDeleteTombstoneHandling: string;
  databaseKeyConverter: string;
  databaseConverter: string;
  sourceConnectorName: string;
  sourceDbType: string;
  sourceTableCollection: string;
  sourceTopic: string;
  kafkaDestinationTargetName: string;
  kafkaConnectorName: string;
  kafkaTargetClusterAlias: string;
  kafkaBootstrapServers: string;
  kafkaConnectHost: string;
  kafkaConnectPort: string;
  kafkaTaskMax: string;
  kafkaReplicationPolicyClass: string;
  kafkaEmitHeartbeatsEnabled: string;
  kafkaRefreshTopicEnabled: string;
  kafkaRefreshTopicsInterval: string;
  kafkaSyncTopicConfigsEnabled: string;
  kafkaSyncTopicAclsEnabled: string;
  kafkaErrorLogEnable: string;
  kafkaErrorTolerance: string;
  kafkaRawAdvancedConfig: string;
  kafkaOutputFormat: string;
  kafkaKeyConverter: string;
  kafkaValueConverter: string;
  kafkaValueConverterSchemaEnable: string;
  kafkaSecurityMode: string;
  kafkaSaslMechanism: string;
  kafkaSaslUsername: string;
  kafkaSaslPassword: string;
  kafkaSaslJaasConfig: string;
  kafkaSslTruststoreLocation: string;
  kafkaSslTruststoreType: string;
  kafkaUseClientCertificate: string;
  kafkaSslKeystoreLocation: string;
  kafkaSslKeystorePassword: string;
  kafkaSslKeyPassword: string;
  kafkaSslEndpointIdentificationAlgorithm: string;
};

export type AddDestinationConnectorModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type SourceDatabaseType = "POSTGRESQL" | "MYSQL" | "MARIADB" | "SQLSERVER" | "ORACLEDB";

export type SourceStepKey = "identity" | "connection" | "scope" | "capture";

export type SourceStep = {
  key: SourceStepKey;
  label: string;
};

export type SourceField = {
  key: string;
  label: string;
  placeholder: string;
  type?: "text" | "number" | "password";
};

export type SourceDatabaseProfile = {
  label: string;
  icon: string;
  iconColor: string;
  steps: SourceStep[];
  connectionFields: SourceField[];
  scopeFields: SourceField[];
  captureFields: SourceField[];
};

export type DatabaseAwareSourceModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editConnectorName?: string;
};

export type DestinationDatabaseType =
  "POSTGRESQL" | "MYSQL" | "MARIADB" | "SQLSERVER" | "ORACLEDB" | "CLICKHOUSE";

export type DestinationStepKey = "identity" | "connection" | "write" | "inherited";

export type DestinationStep = {
  key: DestinationStepKey;
  label: string;
};

export type DestinationProfile = {
  label: string;
  icon: string;
  iconColor: string;
  steps: DestinationStep[];
};

export type DatabaseAwareDestinationModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editConnectorName?: string;
  editSourceName?: string;
};

export type TCdcConnectorMetadata = {
  source?: string | null;
  sourceType?: string | null;
  source_type?: string | null;
  sourceConnectorName?: string | null;
  source_connector_name?: string | null;
  connectorSourceName?: string | null;
  destinationType?: string | null;
  destination_type?: string | null;
  destinationConnectorName?: string | null;
  destination_connector_name?: string | null;
  connectorDestinationName?: string | null;
  connector_name_destination?: string | null;
  topicKafka?: string | null;
  topic_kafka?: string | null;
  status?: string | null;
  topic?: string | null;
  connectorStatus?: string | null;
  connector_status?: string | null;
};

export type TCdcConnectorsResponse = {
  success: boolean;
  data?: TCdcConnectorMetadata[] | null;
  error?: {
    code?: string;
    message?: string;
  } | null;
};

export type TCdcConnectorsTableResponse = {
  data: {
    content: TCdcConnectorData[];
    totalPages: number;
    totalElements: number;
  };
  status: string;
  message: string;
};

export type TCdcConnectionTestPayload = {
  type: string;
  host: string;
  port: number;
  databaseName: string;
  username: string;
  password: string;
  ssl?: boolean;
  sslMode?: string;
  sslRootCert?: string;
  sslCert?: string;
  sslKey?: string;
};

export type TCdcConnectionTestResponse = {
  success?: boolean;
  data?: {
    connected?: boolean;
    error?: string;
  } | null;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcAvailabilityResponse = {
  success?: boolean;
  data?: boolean;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcSslUploadTarget =
  | "CLICKHOUSE"
  | "POSTGRESQL"
  | "MYSQL"
  | "MARIADB"
  | "SQLSERVER"
  | "ORACLE"
  | "KAFKA_SOURCE"
  | "KAFKA_TARGET";

export type TCdcSslField = "sslRootCert" | "sslCert" | "sslKey";

export type TCdcSslUploadResponse = {
  success?: boolean;
  data?: {
    path?: string;
  } | null;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcSinkConnectorPayload = {
  name: string;
  config: Record<string, string | boolean>;
};

export type TCdcSinkConnectorResponse = {
  success?: boolean;
  data?: unknown;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcSourceConnectorPayload = {
  name: string;
  config: Record<string, string>;
};

export type TCdcKafkaConnectorPayload = {
  name: string;
  config: Record<string, string | boolean>;
  connectUrl?: string;
};

export type TCdcConnectorCreateResponse = TCdcSinkConnectorResponse;

export type TCdcConnectorActionPayload = {
  name: string;
  connectUrl: string;
};

export type TCdcConnectorActionResponse = {
  success?: boolean;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcConnectorStatusParams = {
  name: string;
  connectUrl?: string;
};

export type TCdcConnectorTaskStatus = {
  id: number | string;
  state: string;
  worker_id?: string | null;
  version?: string | null;
  trace?: string | null;
};

export type TCdcConnectorRuntimeStatus = {
  name: string;
  connector: {
    state: string;
    worker_id?: string | null;
    version?: string | null;
    trace?: string | null;
  };
  tasks: TCdcConnectorTaskStatus[];
  type?: string | null;
};

export type TCdcConnectorStatusResponse = {
  success?: boolean;
  data?: TCdcConnectorRuntimeStatus;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcConnectorConfigParams = {
  name: string;
  connectUrl: string;
};

export type TCdcConnectorConfig = {
  name: string;
  config: Record<string, string>;
};

export type TCdcConnectorConfigResponse = {
  success?: boolean;
  data?: TCdcConnectorConfig | Record<string, string>;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};

export type TCdcConnectorDetailsParams = {
  connector: string;
  connectUrl: string;
};

export type TCdcLineageNode = {
  id: string;
  label: string;
  type: "SOURCE" | "SINK" | string;
  layer: string;
  status: string;
  dbType: string;
  ip: string | null;
  databaseIncludeList: string[];
  schemaIncludeList: string[];
  tableIncludeList: string[];
  topics: string[];
};

export type TCdcLineageEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
};

export type TCdcConnectorDetails = {
  connectorName: string;
  type: string;
  status: string;
  nodes: TCdcLineageNode[];
  edges: TCdcLineageEdge[];
};

export type TCdcConnectorDetailsResponse = {
  success?: boolean;
  data?: TCdcConnectorDetails;
  error?: {
    code?: string;
    message?: string;
  } | null;
  message?: string;
};
