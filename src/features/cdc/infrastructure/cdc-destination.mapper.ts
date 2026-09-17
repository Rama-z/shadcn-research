import type {
  CdcDatabaseDestinationDraft,
  CdcDatabaseDestinationSaveCommand,
  CdcDatabaseDestinationType,
  CdcDestinationDraft,
} from "../domain/cdc-destination";
import { mapCdcKafkaDraft } from "./cdc-kafka.mapper";

interface CdcDestinationConfigData {
  readonly name?: string;
  readonly config: Readonly<Record<string, string>>;
}

export function mapCdcDestinationDraft(
  requestedName: string,
  data: CdcDestinationConfigData
): CdcDestinationDraft {
  const databaseDraft = mapCdcDatabaseDestinationDraft(requestedName, data);
  if (databaseDraft) return databaseDraft;

  return mapCdcKafkaDraft(requestedName, data);
}

export function mapCdcDatabaseDestinationDraft(
  requestedName: string,
  data: CdcDestinationConfigData
): CdcDatabaseDestinationDraft | null {
  const connectorClass = data.config["connector.class"];
  if (connectorClass?.includes("MirrorSource")) return null;

  const databaseType = getDatabaseDestinationType(data.config["connection.url"], connectorClass);
  const parsedSettings: Record<string, string> =
    databaseType === "CLICKHOUSE"
      ? { "clickhouse.target.table": getClickHouseTargetTable(data.config.topic2TableMap) }
      : parseJdbcUrl(data.config["connection.url"], databaseType);
  const settings: Record<string, string> = {
    ...data.config,
    ...parsedSettings,
    "destination.type": "database",
  };
  const passwordKey = databaseType === "CLICKHOUSE" ? "password" : "connection.password";
  const retainedPassword = settings[passwordKey];

  delete settings.name;
  delete settings[passwordKey];
  if (databaseType !== "CLICKHOUSE") delete settings["connection.url"];

  return {
    kind: "database",
    name: data.name?.trim() || requestedName.trim(),
    databaseType,
    settings,
    ...(retainedPassword ? { retainedPassword } : {}),
  };
}

export function mapCdcDatabaseDestinationSaveRequest(command: CdcDatabaseDestinationSaveCommand) {
  return command.databaseType === "CLICKHOUSE"
    ? mapClickHouseSaveRequest(command)
    : mapJdbcSaveRequest(command);
}

function mapJdbcSaveRequest(command: CdcDatabaseDestinationSaveCommand) {
  const settings = { ...command.settings };
  const password = settings["connection.password"]?.trim() || command.retainedPassword || "";
  const config: Record<string, string> = {
    "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
    "tasks.max": settings["tasks.max"] || "1",
    topics: settings.topics || "",
    "connection.url": buildJdbcUrl(
      command.databaseType as Exclude<CdcDatabaseDestinationType, "CLICKHOUSE">,
      settings
    ),
    "connection.username": settings["connection.username"] || "",
    "connection.password": password,
    "table.name.format": buildTargetTableName(command.databaseType, settings),
    "primary.key.fields": settings["primary.key.fields"] || "",
    "primary.key.mode": settings["primary.key.mode"] || "record_key",
    "insert.mode": settings["insert.mode"] || "upsert",
    "schema.evolution": settings["schema.evolution"] || "basic",
    "delete.enabled": settings["delete.enabled"] || "true",
    "batch.size": settings["batch.size"] || "3000",
    "quote.identifiers": settings["quote.identifiers"] || "false",
    "delete.tombstone.handling.mode": settings["delete.tombstone.handling.mode"] || "",
  };

  return { name: command.name.trim(), config };
}

function mapClickHouseSaveRequest(command: CdcDatabaseDestinationSaveCommand) {
  const settings = { ...command.settings };
  const targetTable = settings["clickhouse.target.table"] || "";
  const password = settings.password?.trim() || command.retainedPassword || "";
  delete settings.name;
  delete settings["clickhouse.target.table"];

  if (settings.ssl !== "true") {
    delete settings.sslRootCert;
    delete settings.sslCert;
    delete settings.sslKey;
    delete settings.sslMode;
  } else {
    settings.sslMode ||= "STRICT";
    for (const key of ["sslRootCert", "sslCert", "sslKey"]) {
      if (!settings[key]?.trim()) delete settings[key];
    }
  }

  const config: Record<string, string> = {
    ...settings,
    "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
    "tasks.max": settings["tasks.max"] || "1",
    topics: settings.topics || "",
    topic2TableMap: `${settings.topics || ""}=${targetTable}`,
    hostname: settings.hostname || "",
    port: settings.port || "8123",
    database: settings.database || "",
    username: settings.username || "",
    password,
    client_version: settings.client_version || "V1",
  };

  return { name: command.name.trim(), config };
}

function getDatabaseDestinationType(
  connectionUrl?: string,
  connectorClass?: string
): CdcDatabaseDestinationType {
  if (connectorClass === "com.clickhouse.kafka.connect.ClickHouseSinkConnector") {
    return "CLICKHOUSE";
  }
  if (connectionUrl?.startsWith("jdbc:mariadb")) return "MARIADB";
  if (connectionUrl?.startsWith("jdbc:mysql")) return "MYSQL";
  if (connectionUrl?.startsWith("jdbc:sqlserver")) return "SQLSERVER";
  if (connectionUrl?.startsWith("jdbc:oracle")) return "ORACLEDB";
  return "POSTGRESQL";
}

function parseJdbcUrl(
  connectionUrl: string | undefined,
  databaseType: CdcDatabaseDestinationType
): Record<string, string> {
  if (!connectionUrl) return {};
  if (databaseType === "SQLSERVER") return parseSqlServerUrl(connectionUrl);
  if (databaseType === "ORACLEDB") return parseOracleUrl(connectionUrl);

  const match = connectionUrl.match(/^jdbc:[^:]+:\/\/([^:/]+):(\d+)\/([^?]+)/i);
  if (!match) return {};
  const parsed: Record<string, string> = {
    "database.host": match[1],
    "database.port": match[2],
    "database.name": match[3],
  };
  const query = connectionUrl.split("?")[1];
  if (!query) return parsed;
  const params = new URLSearchParams(query);

  if (databaseType === "POSTGRESQL") {
    const sslMode = params.get("sslmode")?.toLowerCase();
    if (sslMode) {
      parsed.ssl = sslMode === "disable" ? "false" : "true";
      parsed.sslMode = sslMode;
    }
    for (const [wireKey, formKey] of [
      ["sslrootcert", "sslRootCert"],
      ["sslcert", "sslCert"],
      ["sslkey", "sslKey"],
    ] as const) {
      const value = params.get(wireKey);
      if (value) parsed[formKey] = value;
    }
  } else {
    parsed["jdbc.options"] = query;
  }
  return parsed;
}

function parseSqlServerUrl(connectionUrl: string): Record<string, string> {
  const match = connectionUrl.match(/^jdbc:sqlserver:\/\/([^:;]+):(\d+);(.+)$/i);
  if (!match) return {};
  const properties = Object.fromEntries(
    match[3].split(";").flatMap((entry) => {
      const separator = entry.indexOf("=");
      return separator < 0 ? [] : [[entry.slice(0, separator), entry.slice(separator + 1)]];
    })
  );
  return {
    "database.host": match[1],
    "database.port": match[2],
    "database.name": properties.databaseName || "",
    "database.encrypt": properties.encrypt || "false",
    "database.trust.server.certificate": properties.trustServerCertificate || "true",
  };
}

function parseOracleUrl(connectionUrl: string): Record<string, string> {
  const match = connectionUrl.match(/^jdbc:oracle:thin:@\/\/([^:/]+):(\d+)\/(.+)$/i);
  return match
    ? {
        "database.host": match[1],
        "database.port": match[2],
        "database.name": match[3],
      }
    : {};
}

function buildJdbcUrl(
  databaseType: Exclude<CdcDatabaseDestinationType, "CLICKHOUSE">,
  settings: Record<string, string>
) {
  const host = settings["database.host"] || "";
  const port = settings["database.port"] || "";
  const database = settings["database.name"] || "";
  if (databaseType === "SQLSERVER") {
    return `jdbc:sqlserver://${host}:${port};databaseName=${database};encrypt=${settings["database.encrypt"] || "false"};trustServerCertificate=${settings["database.trust.server.certificate"] || "true"}`;
  }
  if (databaseType === "ORACLEDB") return `jdbc:oracle:thin:@//${host}:${port}/${database}`;

  const protocol =
    databaseType === "POSTGRESQL" ? "postgresql" : databaseType === "MARIADB" ? "mariadb" : "mysql";
  const jdbcOptions = settings["jdbc.options"]?.trim().replace(/^\?/, "");
  const postgresSslOptions =
    databaseType === "POSTGRESQL" && settings.ssl === "true"
      ? [
          `sslmode=${settings.sslMode || "prefer"}`,
          settings.sslRootCert ? `sslrootcert=${settings.sslRootCert}` : "",
          settings.sslCert ? `sslcert=${settings.sslCert}` : "",
          settings.sslKey ? `sslkey=${settings.sslKey}` : "",
        ]
          .filter(Boolean)
          .join("&")
      : "";
  const options = [jdbcOptions, postgresSslOptions].filter(Boolean).join("&");
  return `jdbc:${protocol}://${host}:${port}/${database}${options ? `?${options}` : ""}`;
}

function buildTargetTableName(
  databaseType: CdcDatabaseDestinationType,
  settings: Record<string, string>
) {
  const targetTable = settings["table.name.format"] || "";
  const schema = settings["database.schema"]?.trim();
  return (databaseType === "POSTGRESQL" ||
    databaseType === "SQLSERVER" ||
    databaseType === "ORACLEDB") &&
    schema &&
    targetTable
    ? `${schema}.${targetTable}`
    : targetTable;
}

function getClickHouseTargetTable(topicToTableMap?: string) {
  return topicToTableMap?.split("=").slice(1).join("=") || "";
}
