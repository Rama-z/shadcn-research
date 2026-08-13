import type {
  DestinationDatabaseType,
  DestinationFormState,
  DestinationProfile,
  DestinationStep,
  DestinationStepKey,
  SourceDatabaseProfile,
  SourceDatabaseType,
  SourceStepKey,
  TConnectorFormState,
} from "./cdc.types";

export const ADD_CONNECTOR_STEPS = [
  "Connector\nIdentity",
  "Database\nConnection",
  "Source Object\nScope",
  "CDC/\nSnapshot",
];

export const INITIAL_CONNECTOR_FORM: TConnectorFormState = {
  step1: {
    databaseType: "",
    connectorName: "",
    taskMax: "",
  },
  step2: {
    databaseHostname: "",
    databasePort: "",
    databaseUsername: "",
    databasePassword: "",
    databaseName: "",
    taskMax: "",
  },
  step3: {
    schemaIncludeList: "",
    tableIncludeList: "",
    snapshotIncludeCollectionList: "",
  },
  step4: {
    snapshotMode: "",
    slotName: "",
    publicationName: "",
    pluginName: "",
    tombstonesOnDelete: "",
  },
};

export const ADD_DESTINATION_DATABASE_STEPS = [
  "Connector\nIdentity",
  "Database\nConnection",
  "Target Table &\nWrite Behaviour",
  "Source / Kafka\nInherited",
];

export const ADD_DESTINATION_KAFKA_STEPS = [
  "Source\nContext",
  "Kafka\nConnection",
  "Output Format\n& Transform",
  "Kafka Destination\nSecurity",
];

export const INITIAL_DESTINATION_FORM: DestinationFormState = {
  sourceName: "",
  destinationType: "database",
  databaseType: "",
  destinationConnectorName: "",
  taskMax: "1",
  destinationDatabaseHost: "",
  destinationDatabasePort: "",
  destinationDatabaseName: "",
  destinationDatabaseUsername: "",
  destinationDatabasePassword: "",
  destinationDatabaseSchema: "public",
  databaseTargetTableName: "",
  databasePrimaryKeyFields: "",
  databaseInsertMode: "insert",
  databaseSchemaEvolution: "none",
  databasePrimaryKeyMode: "",
  databaseDeleteEnabled: "",
  databaseBatchSize: "",
  databaseDestinationTransformMode: "io.debezium.transforms.ExtractNewRecordState",
  databaseDeleteTombstoneHandling: "",
  databaseKeyConverter: "org.apache.kafka.connect.json.JsonConverter",
  databaseConverter: "org.apache.kafka.connect.json.JsonConverter",
  sourceConnectorName: "",
  sourceDbType: "",
  sourceTableCollection: "",
  sourceTopic: "",
  kafkaDestinationTargetName: "",
  kafkaConnectorName: "",
  kafkaTargetClusterAlias: "",
  kafkaBootstrapServers: "",
  kafkaConnectHost: "",
  kafkaConnectPort: "",
  kafkaTaskMax: "",
  kafkaReplicationPolicyClass: "",
  kafkaEmitHeartbeatsEnabled: "",
  kafkaRefreshTopicEnabled: "",
  kafkaRefreshTopicsInterval: "",
  kafkaSyncTopicConfigsEnabled: "",
  kafkaSyncTopicAclsEnabled: "",
  kafkaErrorLogEnable: "",
  kafkaErrorTolerance: "",
  kafkaRawAdvancedConfig: "",
  kafkaOutputFormat: "",
  kafkaKeyConverter: "",
  kafkaValueConverter: "",
  kafkaValueConverterSchemaEnable: "",
  kafkaSecurityMode: "",
  kafkaSaslMechanism: "",
  kafkaSaslUsername: "",
  kafkaSaslPassword: "",
  kafkaSaslJaasConfig: "",
  kafkaSslTruststoreLocation: "",
  kafkaSslTruststoreType: "",
  kafkaUseClientCertificate: "",
  kafkaSslKeystoreLocation: "",
  kafkaSslKeystorePassword: "",
  kafkaSslKeyPassword: "",
  kafkaSslEndpointIdentificationAlgorithm: "",
};

export const SOURCE_DATABASE_PROFILES: Record<SourceDatabaseType, SourceDatabaseProfile> = {
  POSTGRESQL: {
    label: "PostgreSQL / Citus DB",
    icon: "PG",
    iconColor: "#172554",
    steps: [
      { key: "identity", label: "Connector\nIdentity" },
      { key: "connection", label: "Database\nConnection" },
      { key: "scope", label: "Source Object\nScope" },
      { key: "capture", label: "CDC /\nSnapshot" },
    ],
    connectionFields: [
      { key: "database.hostname", label: "Database Hostname", placeholder: "e.g. 172.16.2.10" },
      { key: "database.port", label: "Database Port", placeholder: "e.g. 5432", type: "number" },
      { key: "database.dbname", label: "Database Name", placeholder: "e.g. source_db" },
      { key: "database.user", label: "Database Username", placeholder: "e.g. cdc_user" },
      {
        key: "database.password",
        label: "Database Password",
        placeholder: "Input database password",
        type: "password",
      },
    ],
    scopeFields: [
      { key: "schema.include.list", label: "Schema Include List", placeholder: "Schema" },
      { key: "table.include.list", label: "Table Include List", placeholder: "Schema.TableName" },
    ],
    captureFields: [
      { key: "snapshot.mode", label: "Snapshot Mode", placeholder: "e.g. initial" },
      { key: "slot.name", label: "Slot Name", placeholder: "e.g. orders_slot" },
      { key: "publication.name", label: "Publication Name", placeholder: "e.g. publication" },
      { key: "plugin.name", label: "Plugin Name", placeholder: "e.g. pgoutput" },
    ],
  },
  MYSQL: {
    label: "MySQL DB",
    icon: "MY",
    iconColor: "#0D9488",
    steps: [
      { key: "identity", label: "Connector\nIdentity" },
      { key: "connection", label: "Database\nConnection" },
      { key: "scope", label: "Source Object\nScope" },
      { key: "capture", label: "Binlog /\nSnapshot" },
    ],
    connectionFields: [],
    scopeFields: [],
    captureFields: [],
  },
  MARIADB: {
    label: "MariaDB DB",
    icon: "MA",
    iconColor: "#2563EB",
    steps: [
      { key: "identity", label: "Connector\nIdentity" },
      { key: "connection", label: "Database\nConnection" },
      { key: "scope", label: "Source Object\nScope" },
      { key: "capture", label: "Binlog /\nSnapshot" },
    ],
    connectionFields: [],
    scopeFields: [],
    captureFields: [],
  },
  SQLSERVER: {
    label: "SQL Server DB",
    icon: "MS",
    iconColor: "#7C3AED",
    steps: [
      { key: "identity", label: "Connector\nIdentity" },
      { key: "connection", label: "Database\nConnection" },
      { key: "scope", label: "Source Object\nScope" },
      { key: "capture", label: "CDC\nConfiguration" },
    ],
    connectionFields: [],
    scopeFields: [],
    captureFields: [],
  },
  ORACLEDB: {
    label: "Oracle DB",
    icon: "OR",
    iconColor: "#DC2626",
    steps: [
      { key: "identity", label: "Connector\nIdentity" },
      { key: "connection", label: "Database\nConnection" },
      { key: "scope", label: "Source Object\nScope" },
      { key: "capture", label: "LogMiner /\nSnapshot" },
    ],
    connectionFields: [],
    scopeFields: [],
    captureFields: [],
  },
};

export const SOURCE_DATABASE_DEFAULTS: Partial<Record<SourceDatabaseType, Record<string, string>>> =
  {
    POSTGRESQL: {
      "database.port": "5432",
      "database.sslmode": "disable",
      "snapshot.mode": "initial",
      "publication.name": "dbz_publication",
      "publication.autocreate.mode": "filtered",
      "plugin.name": "pgoutput",
      "tombstones.on.delete": "false",
    },
    MYSQL: {
      "tasks.max": "1",
      "database.port": "3306",
      "snapshot.mode": "initial",
      "tombstones.on.delete": "false",
    },
    MARIADB: {
      "tasks.max": "1",
      "database.port": "3306",
      "snapshot.mode": "initial",
      "tombstones.on.delete": "false",
    },
    SQLSERVER: {
      "tasks.max": "1",
      "database.port": "1433",
      "database.encrypt": "false",
      "snapshot.mode": "initial",
      "tombstones.on.delete": "false",
    },
    ORACLEDB: {
      "tasks.max": "1",
      "database.port": "1521",
      "snapshot.mode": "initial",
      "tombstones.on.delete": "false",
      "decimal.handling.mode": "precise",
    },
  };

export const SOURCE_STEPPER_TOOLTIPS: Partial<Record<SourceStepKey, string>> = {
  identity:
    "This step is used to set the initial identity of the source connector. Select the database type, then enter a unique connector name to make it easy to find in monitoring. Technical settings like Task Max are placed in Additional Settings since users typically don't need to change them.",
  connection:
    "This step is for entering access details to the source database. Make sure the host, port, database, username, and password are accessible from the CDC/Kafka Connect server. Use the Test Connection button to verify the connection before proceeding.",
  scope:
    "This step determines which data will be monitored by the CDC. Select the schema/database and the table you want to replicate. If you choose more than one table, Debezium typically creates a separate Kafka topic for each table.",
  capture:
    "This step determines which data will be monitored by the CDC. Select the schema/database and the table you want to replicate. If you choose more than one table, Debezium typically creates a separate Kafka topic for each table.",
};

export const DATABASE_AWARE_DESTINATION_STEPS: DestinationStep[] = [
  { key: "identity", label: "Connector\nIdentity" },
  { key: "connection", label: "Database\nConnection" },
  { key: "write", label: "Target Table &\nWrite Behaviour" },
  { key: "inherited", label: "Source / Kafka\nInherited" },
];

export const DATABASE_AWARE_KAFKA_STEPS: DestinationStep[] = [
  { key: "identity", label: "Source\nContext" },
  { key: "connection", label: "Target Kafka\nDestination" },
  { key: "write", label: "Message\nConverters" },
];

export const DESTINATION_DATABASE_PROFILES: Record<DestinationDatabaseType, DestinationProfile> = {
  POSTGRESQL: {
    label: "PostgreSQL / Citus DB",
    icon: "PG",
    iconColor: "#172554",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
  MYSQL: {
    label: "MySQL DB",
    icon: "MY",
    iconColor: "#0D9488",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
  MARIADB: {
    label: "MariaDB DB",
    icon: "MA",
    iconColor: "#2563EB",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
  SQLSERVER: {
    label: "SQL Server DB",
    icon: "MS",
    iconColor: "#7C3AED",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
  ORACLEDB: {
    label: "Oracle DB",
    icon: "OR",
    iconColor: "#DC2626",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
  CLICKHOUSE: {
    label: "ClickHouse DB",
    icon: "CH",
    iconColor: "#EAB308",
    steps: DATABASE_AWARE_DESTINATION_STEPS,
  },
};

export const POSTGRES_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  "database.port": "5432",
  "database.schema": "public",
  ssl: "false",
  sslMode: "prefer",
  "quote.identifiers": "false",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
};

export const MARIADB_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  "jdbc.options": "useSSL=false&allowPublicKeyRetrieval=true",
  "database.port": "3306",
  "quote.identifiers": "false",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
};

export const MYSQL_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  "jdbc.options": "useSSL=false&allowPublicKeyRetrieval=true",
  "database.port": "3306",
  "quote.identifiers": "false",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
};

export const SQLSERVER_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  "database.port": "1433",
  "database.schema": "dbo",
  "quote.identifiers": "false",
  "database.encrypt": "false",
  "database.trust.server.certificate": "true",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
};

export const ORACLE_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  "database.port": "1521",
  "database.schema": "ORACLE_SINK",
  "quote.identifiers": "false",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
};

export const CLICKHOUSE_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "database",
  "tasks.max": "1",
  port: "8123",
  "quote.identifiers": "false",
  "primary.key.mode": "record_key",
  "insert.mode": "upsert",
  "schema.evolution": "basic",
  "delete.enabled": "true",
  "batch.size": "3000",
  "db.transform.mode": "Normal Debezium",
  ssl: "false",
  sslMode: "STRICT",
  client_version: "V1",
  exactlyOnce: "false",
  "errors.retry.timeout": "60",
  "key.converter": "org.apache.kafka.connect.json.JsonConverter",
  "key.converter.schemas.enable": "false",
  "value.converter": "org.apache.kafka.connect.json.JsonConverter",
  "value.converter.schemas.enable": "false",
  transforms: "unwrap",
  "transforms.unwrap.type": "io.debezium.transforms.ExtractNewRecordState",
  "transforms.unwrap.drop.tombstones": "true",
  "transforms.unwrap.delete.handling.mode": "rewrite",
  "transforms.unwrap.add.fields": "op,table,source.ts_ms",
  clickhouseSettings: "async_insert=1,wait_for_async_insert=1",
};

export const KAFKA_DESTINATION_DEFAULTS: Record<string, string> = {
  "destination.type": "kafka",
  "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
  "tasks.max": "1",
  "output.format": "normal",
  "key.converter": "org.apache.kafka.connect.json.JsonConverter",
  "value.converter": "org.apache.kafka.connect.json.JsonConverter",
  "target.cluster.security.protocol": "PLAINTEXT",
  "ui.use_mtls": "true",
};

export const DESTINATION_STEPPER_TOOLTIPS: Partial<Record<DestinationStepKey, string>> = {
  identity:
    "In this step, select the source connector you created, then set the replication target as the database. The destination connector name must be unique for easy monitoring on the dashboard.",
  connection:
    "Enter the target database address that will receive the CDC data. Use a host and port accessible by the Kafka Connect server. After filling in the fields, click Test Connection to verify the basic connection.",
  write:
    "Specify the target table, primary key columns, and how the connector writes data. For CDC, upsert mode is usually safest since new data is inserted and old data updated based on the primary key.",
  inherited:
    "This section shows information from the selected source connector. Fields are read-only so users don’t need to re-enter the topic, source table, or source connector name.",
};

export const KAFKA_STEPPER_TOOLTIPS: Partial<Record<DestinationStepKey, string>> = {
  identity:
    "Select the source connector, then check the topics and tables/collections that appear. This information will be used as the data source sent to the target Kafka.",
  connection:
    "Set the target Kafka identity and connection details. Provide a recognizable target name, a unique connector name, and the maximum number of connector tasks.",
  write: "Configure the JSON key and value converters used to deliver records to the target Kafka.",
};
