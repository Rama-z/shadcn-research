import { describe, expect, it } from "vitest";

import {
  ADD_CONNECTOR_STEPS,
  ADD_DESTINATION_DATABASE_STEPS,
  ADD_DESTINATION_KAFKA_STEPS,
  CLICKHOUSE_DESTINATION_DEFAULTS,
  DATABASE_AWARE_DESTINATION_STEPS,
  DATABASE_AWARE_KAFKA_STEPS,
  DESTINATION_DATABASE_PROFILES,
  INITIAL_CONNECTOR_FORM,
  INITIAL_DESTINATION_FORM,
  KAFKA_DESTINATION_DEFAULTS,
  SOURCE_DATABASE_DEFAULTS,
  SOURCE_DATABASE_PROFILES,
} from "./cdc.constant";

describe("CDC constants", () => {
  it("defines the source and destination wizard steps", () => {
    expect(ADD_CONNECTOR_STEPS).toHaveLength(4);
    expect(ADD_DESTINATION_DATABASE_STEPS).toEqual([
      "Connector\nIdentity",
      "Database\nConnection",
      "Target Table &\nWrite Behaviour",
      "Source / Kafka\nInherited",
    ]);
    expect(ADD_DESTINATION_KAFKA_STEPS).toHaveLength(4);
    expect(DATABASE_AWARE_DESTINATION_STEPS).toHaveLength(4);
    expect(DATABASE_AWARE_KAFKA_STEPS).toHaveLength(3);
  });

  it("provides empty form state without sharing mutable nested objects", () => {
    expect(INITIAL_CONNECTOR_FORM).toMatchObject({
      step1: { databaseType: "", connectorName: "", taskMax: "" },
      step2: { databaseHostname: "", databasePort: "" },
      step3: { tableIncludeList: "" },
      step4: { snapshotMode: "" },
    });
    expect(INITIAL_DESTINATION_FORM).toMatchObject({
      destinationType: "database",
      taskMax: "1",
      destinationDatabaseSchema: "public",
      databaseInsertMode: "insert",
      kafkaOutputFormat: "",
    });

    expect(INITIAL_CONNECTOR_FORM.step1).not.toBe(INITIAL_CONNECTOR_FORM.step2);
    expect(
      Object.values(INITIAL_DESTINATION_FORM).every((value) => typeof value === "string")
    ).toBe(true);
  });

  it("contains profiles and defaults for every supported source database", () => {
    expect(Object.keys(SOURCE_DATABASE_PROFILES)).toEqual([
      "POSTGRESQL",
      "MYSQL",
      "MARIADB",
      "SQLSERVER",
      "ORACLEDB",
    ]);

    for (const [databaseType, profile] of Object.entries(SOURCE_DATABASE_PROFILES)) {
      expect(profile.label).toBeTruthy();
      expect(profile.icon).toHaveLength(2);
      expect(profile.steps).toHaveLength(4);
      expect(
        SOURCE_DATABASE_DEFAULTS[databaseType as keyof typeof SOURCE_DATABASE_DEFAULTS]
      ).toBeDefined();
    }

    expect(SOURCE_DATABASE_PROFILES.POSTGRESQL.connectionFields).toHaveLength(5);
    expect(SOURCE_DATABASE_PROFILES.MYSQL.connectionFields).toEqual([]);
    expect(SOURCE_DATABASE_DEFAULTS.POSTGRESQL).toMatchObject({
      "database.port": "5432",
      "snapshot.mode": "initial",
      "plugin.name": "pgoutput",
    });
  });

  it("contains destination profiles and destination defaults", () => {
    expect(Object.keys(DESTINATION_DATABASE_PROFILES)).toEqual([
      "POSTGRESQL",
      "MYSQL",
      "MARIADB",
      "SQLSERVER",
      "ORACLEDB",
      "CLICKHOUSE",
    ]);
    expect(
      Object.values(DESTINATION_DATABASE_PROFILES).every((profile) => profile.steps.length > 0)
    ).toBe(true);
    expect(KAFKA_DESTINATION_DEFAULTS).toMatchObject({
      "destination.type": "kafka",
      "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
      "ui.use_mtls": "true",
    });
    expect(CLICKHOUSE_DESTINATION_DEFAULTS).toMatchObject({
      "destination.type": "database",
      port: "8123",
      client_version: "V1",
      transforms: "unwrap",
    });
  });
});
