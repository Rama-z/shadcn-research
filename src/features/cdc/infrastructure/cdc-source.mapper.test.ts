import { describe, expect, it } from "vitest";

import { mapCdcSourceDraft, mapCdcSourceSaveRequest } from "./cdc-source.mapper";

describe("CDC source mapper", () => {
  it("hydrates an edit draft without exposing the stored password to form settings", () => {
    expect(
      mapCdcSourceDraft("orders-source", {
        name: "orders-source",
        config: {
          "connector.class": "io.debezium.connector.mysql.MySqlConnector",
          "database.hostname": "mysql.internal",
          "database.password": "stored-secret",
        },
      })
    ).toEqual({
      name: "orders-source",
      databaseType: "MYSQL",
      settings: {
        "connector.class": "io.debezium.connector.mysql.MySqlConnector",
        "database.hostname": "mysql.internal",
      },
      retainedPassword: "stored-secret",
    });
  });

  it("maps a PostgreSQL create command to its canonical wire configuration", () => {
    expect(
      mapCdcSourceSaveRequest({
        mode: "create",
        name: " orders-source ",
        databaseType: "POSTGRESQL",
        settings: {
          "tasks.max": "1",
          "database.hostname": "db.internal",
          "database.password": "secret",
          "database.sslmode": "disable",
          "database.sslrootcert": "/secret/ca.crt",
          "topic.prefix": "legacy-prefix",
        },
      })
    ).toEqual({
      name: "orders-source",
      config: {
        "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
        "tasks.max": "1",
        "database.hostname": "db.internal",
        "database.password": "secret",
        "database.sslmode": "disable",
        "publication.autocreate.mode": "filtered",
      },
    });
  });

  it("retains an existing edit password only when no replacement was entered", () => {
    expect(
      mapCdcSourceSaveRequest({
        mode: "update",
        name: "orders-source",
        databaseType: "MYSQL",
        retainedPassword: "stored-secret",
        settings: { "database.hostname": "mysql.internal", "database.password": "" },
      }).config["database.password"]
    ).toBe("stored-secret");
  });
});
