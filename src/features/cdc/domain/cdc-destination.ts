import type { CdcKafkaSecretKey } from "./cdc-kafka";

export const CDC_DATABASE_DESTINATION_TYPES = [
  "POSTGRESQL",
  "MYSQL",
  "MARIADB",
  "SQLSERVER",
  "ORACLEDB",
  "CLICKHOUSE",
] as const;

export type CdcDatabaseDestinationType = (typeof CDC_DATABASE_DESTINATION_TYPES)[number];

export interface CdcDatabaseDestinationDraft {
  readonly kind: "database";
  readonly name: string;
  readonly databaseType: CdcDatabaseDestinationType;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedPassword?: string;
}

export interface CdcKafkaDestinationDraft {
  readonly kind: "kafka";
  readonly name: string;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedSecrets: Readonly<Partial<Record<CdcKafkaSecretKey, string>>>;
}

export type CdcDestinationDraft = CdcDatabaseDestinationDraft | CdcKafkaDestinationDraft;

export interface CdcDatabaseDestinationSaveCommand {
  readonly mode: "create" | "update";
  readonly name: string;
  readonly databaseType: CdcDatabaseDestinationType;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedPassword?: string;
}
