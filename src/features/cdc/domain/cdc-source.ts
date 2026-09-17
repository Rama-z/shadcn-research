export const CDC_SOURCE_DATABASE_TYPES = [
  "POSTGRESQL",
  "MYSQL",
  "MARIADB",
  "SQLSERVER",
  "ORACLEDB",
] as const;

export type CdcSourceDatabaseType = (typeof CDC_SOURCE_DATABASE_TYPES)[number];

export interface CdcSourceDraft {
  readonly name: string;
  readonly databaseType: CdcSourceDatabaseType;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedPassword?: string;
}

export interface CdcSourceSaveCommand {
  readonly mode: "create" | "update";
  readonly name: string;
  readonly databaseType: CdcSourceDatabaseType;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedPassword?: string;
}

export type CdcSourceAvailabilityKind = "publication" | "slot";

export function getCdcSourceConnectorClass(databaseType: CdcSourceDatabaseType) {
  if (databaseType === "MYSQL") return "io.debezium.connector.mysql.MySqlConnector";
  if (databaseType === "MARIADB") return "io.debezium.connector.mariadb.MariaDbConnector";
  if (databaseType === "SQLSERVER") {
    return "io.debezium.connector.sqlserver.SqlServerConnector";
  }
  if (databaseType === "ORACLEDB") return "io.debezium.connector.oracle.OracleConnector";
  return "io.debezium.connector.postgresql.PostgresConnector";
}

export function getCdcSourceDatabaseType(connectorClass?: string): CdcSourceDatabaseType {
  const normalizedClass = connectorClass?.toLowerCase() ?? "";
  if (normalizedClass.includes("mysql")) return "MYSQL";
  if (normalizedClass.includes("mariadb")) return "MARIADB";
  if (normalizedClass.includes("sqlserver")) return "SQLSERVER";
  if (normalizedClass.includes("oracle")) return "ORACLEDB";
  return "POSTGRESQL";
}
