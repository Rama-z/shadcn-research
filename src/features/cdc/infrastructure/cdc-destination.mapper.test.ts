import { describe, expect, it } from "vitest";

import {
  mapCdcDatabaseDestinationDraft,
  mapCdcDatabaseDestinationSaveRequest,
} from "./cdc-destination.mapper";

describe("CDC database destination mapper", () => {
  it.each([
    {
      name: "PostgreSQL",
      url: "jdbc:postgresql://pg.internal:5432/warehouse?sslmode=verify-full&sslrootcert=/ssl/ca.crt",
      databaseType: "POSTGRESQL",
      expected: {
        "database.host": "pg.internal",
        "database.port": "5432",
        "database.name": "warehouse",
        ssl: "true",
        sslMode: "verify-full",
        sslRootCert: "/ssl/ca.crt",
      },
    },
    {
      name: "SQL Server",
      url: "jdbc:sqlserver://sql.internal:1433;databaseName=Orders;encrypt=true;trustServerCertificate=false",
      databaseType: "SQLSERVER",
      expected: {
        "database.host": "sql.internal",
        "database.port": "1433",
        "database.name": "Orders",
        "database.encrypt": "true",
        "database.trust.server.certificate": "false",
      },
    },
    {
      name: "Oracle",
      url: "jdbc:oracle:thin:@//oracle.internal:1521/ORCLPDB1",
      databaseType: "ORACLEDB",
      expected: {
        "database.host": "oracle.internal",
        "database.port": "1521",
        "database.name": "ORCLPDB1",
      },
    },
  ] as const)("hydrates $name edit settings", ({ url, databaseType, expected }) => {
    expect(
      mapCdcDatabaseDestinationDraft("orders-sink", {
        name: "orders-sink",
        config: {
          "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
          "connection.url": url,
          "connection.username": "sink",
          "connection.password": "stored-secret",
          "table.name.format": "public.orders",
        },
      })
    ).toMatchObject({
      kind: "database",
      name: "orders-sink",
      databaseType,
      settings: expected,
      retainedPassword: "stored-secret",
    });
  });

  it("hydrates ClickHouse target table and keeps its password outside rendered settings", () => {
    const draft = mapCdcDatabaseDestinationDraft("clickhouse-sink", {
      config: {
        "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
        hostname: "clickhouse.internal",
        password: "stored-secret",
        topics: "source.public.orders",
        topic2TableMap: "source.public.orders=analytics.orders",
      },
    });

    expect(draft).toMatchObject({
      kind: "database",
      databaseType: "CLICKHOUSE",
      settings: { "clickhouse.target.table": "analytics.orders" },
      retainedPassword: "stored-secret",
    });
    expect(draft?.settings.password).toBeUndefined();
  });

  it("maps PostgreSQL and ClickHouse forms to canonical wire payloads", () => {
    expect(
      mapCdcDatabaseDestinationSaveRequest({
        mode: "create",
        name: " postgres-sink ",
        databaseType: "POSTGRESQL",
        settings: {
          "database.host": "pg.internal",
          "database.port": "5432",
          "database.name": "warehouse",
          "database.schema": "public",
          "connection.username": "sink",
          "connection.password": "secret",
          "table.name.format": "orders",
          ssl: "true",
          sslMode: "require",
        },
      })
    ).toMatchObject({
      name: "postgres-sink",
      config: {
        "connector.class": "io.debezium.connector.jdbc.JdbcSinkConnector",
        "connection.url": "jdbc:postgresql://pg.internal:5432/warehouse?sslmode=require",
        "table.name.format": "public.orders",
      },
    });

    expect(
      mapCdcDatabaseDestinationSaveRequest({
        mode: "update",
        name: "clickhouse-sink",
        databaseType: "CLICKHOUSE",
        retainedPassword: "stored-secret",
        settings: {
          topics: "source.public.orders",
          hostname: "clickhouse.internal",
          port: "8123",
          database: "analytics",
          username: "sink",
          password: "",
          "clickhouse.target.table": "orders",
          ssl: "false",
        },
      })
    ).toMatchObject({
      config: {
        "connector.class": "com.clickhouse.kafka.connect.ClickHouseSinkConnector",
        password: "stored-secret",
        topic2TableMap: "source.public.orders=orders",
      },
    });
  });

  it("leaves Kafka drafts outside this slice", () => {
    expect(
      mapCdcDatabaseDestinationDraft("mirror-sink", {
        config: { "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector" },
      })
    ).toBeNull();
  });
});
