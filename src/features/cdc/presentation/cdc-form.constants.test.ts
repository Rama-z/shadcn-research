import { describe, expect, it } from "vitest";

import {
  CLICKHOUSE_DESTINATION_DEFAULTS,
  DATABASE_AWARE_DESTINATION_STEPS,
  DATABASE_AWARE_KAFKA_STEPS,
  DESTINATION_DATABASE_PROFILES,
  KAFKA_DESTINATION_DEFAULTS,
  SOURCE_DATABASE_DEFAULTS,
  SOURCE_DATABASE_PROFILES,
} from "./cdc-form.constants";

describe("CDC constants", () => {
  it("defines the source and destination wizard steps", () => {
    expect(DATABASE_AWARE_DESTINATION_STEPS).toHaveLength(4);
    expect(DATABASE_AWARE_KAFKA_STEPS).toHaveLength(3);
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
