import { describe, expect, it } from "vitest";

import { getCdcKafkaSecretIntents } from "../domain/cdc-kafka";
import { mapCdcKafkaDraft, mapCdcKafkaSaveRequest } from "./cdc-kafka.mapper";

describe("CDC Kafka config mapper", () => {
  it("keeps stored secrets outside the rendered edit draft", () => {
    const draft = mapCdcKafkaDraft("mirror-one", {
      config: {
        "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
        "target.cluster.security.protocol": "SASL_SSL",
        "ui.target_sasl_username": "reader",
        "ui.target_sasl_password": "stored-sasl",
        "target.cluster.ssl.truststore.password": "stored-truststore",
        "target.cluster.ssl.keystore.password": "stored-keystore",
        "target.cluster.ssl.key.password": "stored-key",
        "target.cluster.ssl.keystore.location": "/ssl/keystore.jks",
      },
    });

    expect(draft.settings["target.cluster.sasl.username"]).toBe("reader");
    expect(draft.settings["ui.use_mtls"]).toBe("true");
    expect(draft.settings["target.cluster.sasl.password"]).toBeUndefined();
    expect(draft.settings["target.cluster.ssl.truststore.password"]).toBeUndefined();
    expect(draft.settings["ui.target_sasl_password"]).toBeUndefined();
    expect(draft.retainedSecrets).toEqual({
      "target.cluster.sasl.password": "stored-sasl",
      "target.cluster.ssl.truststore.password": "stored-truststore",
      "target.cluster.ssl.keystore.password": "stored-keystore",
      "target.cluster.ssl.key.password": "stored-key",
    });
  });

  it("preserves unchanged secrets, replaces explicit values, and removes inactive security fields", () => {
    const settings = {
      "target.cluster.security.protocol": "SASL_SSL",
      "ui.use_mtls": "true",
      "target.cluster.sasl.password": "new-sasl",
      "target.cluster.ssl.keystore.location": "/ssl/keystore.jks",
    };
    const payload = mapCdcKafkaSaveRequest({
      mode: "update",
      name: " mirror-one ",
      settings,
      secretIntents: getCdcKafkaSecretIntents(settings),
      retainedSecrets: {
        "target.cluster.sasl.password": "stored-sasl",
        "target.cluster.ssl.truststore.password": "stored-truststore",
        "target.cluster.ssl.keystore.password": "stored-keystore",
        "target.cluster.ssl.key.password": "stored-key",
      },
      sourceDatabaseType: "POSTGRESQL",
      sourceTable: "public.orders",
    });
    expect(payload).toMatchObject({
      name: "mirror-one",
      config: {
        "target.cluster.sasl.password": "new-sasl",
        "target.cluster.ssl.truststore.password": "stored-truststore",
        "target.cluster.ssl.keystore.password": "stored-keystore",
        "target.cluster.ssl.key.password": "stored-key",
        "source.db.type": "POSTGRESQL",
        "source.table.collection": "public.orders",
      },
    });

    const plainSettings = { "target.cluster.security.protocol": "PLAINTEXT" };
    const plainPayload = mapCdcKafkaSaveRequest({
      mode: "update",
      name: "mirror-one",
      settings: plainSettings,
      secretIntents: getCdcKafkaSecretIntents(plainSettings),
      retainedSecrets: { "target.cluster.sasl.password": "stored-sasl" },
    });
    expect(plainPayload.config["target.cluster.sasl.password"]).toBeUndefined();
  });
});
