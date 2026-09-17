import { CDC_KAFKA_SECRET_KEYS, type CdcKafkaSecretKey } from "./cdc-kafka";

export const CDC_KAFKA_DESTINATION_DEFAULTS: Readonly<Record<string, string>> = {
  "destination.type": "kafka",
  "connector.class": "org.apache.kafka.connect.mirror.MirrorSourceConnector",
  "tasks.max": "1",
  "output.format": "normal",
  "key.converter": "org.apache.kafka.connect.json.JsonConverter",
  "value.converter": "org.apache.kafka.connect.json.JsonConverter",
  "target.cluster.security.protocol": "PLAINTEXT",
  "ui.use_mtls": "true",
};

const REMOVED_KEYS = new Set([
  "destination.target.name",
  "target.cluster.alias",
  "value.converter.schemas.enable",
  "replication.policy.class",
  "emit.heartbeats.enabled",
  "refresh.topics.enabled",
  "refresh.topics.interval.seconds",
  "sync.topic.configs.enabled",
  "sync.topic.acls.enabled",
  "errors.log.enable",
  "errors.tolerance",
  "raw.advanced.config",
  "ui.target_sasl_username",
  "ui.target_sasl_password",
  "ssl.use.client.certificate",
  "ssl.keystore.location",
  "ssl.keystore.password",
  "ssl.key.password",
  "ssl.endpoint.identification.algorithm",
  "security.mode",
  "sasl.mechanism",
  "sasl.username",
  "sasl.password",
  "sasl.jaas.config",
  "ssl.truststore.location",
  "ssl.truststore.password",
  "ssl.truststore.type",
]);

export function isKafkaSaslProtocol(protocol?: string) {
  return protocol === "SASL_PLAINTEXT" || protocol === "SASL_SSL";
}

export function isKafkaSslProtocol(protocol?: string) {
  return protocol === "SSL" || protocol === "SASL_SSL";
}

export function hasKafkaMtlsConfiguration(config?: Readonly<Record<string, string>>) {
  return (
    config?.["ui.use_mtls"] === "true" ||
    config?.["ssl.use.client.certificate"] === "true" ||
    Boolean(
      config?.["target.cluster.ssl.keystore.location"]?.trim() ||
      config?.["ssl.keystore.location"]?.trim()
    )
  );
}

export function normalizeKafkaSecurityConfiguration(
  config: Readonly<Record<string, string>>,
  applyDefaults = false
) {
  const normalized = { ...config };
  const protocol = normalized["target.cluster.security.protocol"] ?? "PLAINTEXT";
  const usesSasl = isKafkaSaslProtocol(protocol);
  const usesSsl = isKafkaSslProtocol(protocol);
  normalized["target.cluster.security.protocol"] = protocol;

  if (usesSasl) {
    if (applyDefaults) normalized["target.cluster.sasl.mechanism"] ||= "PLAIN";
  } else {
    for (const key of [
      "target.cluster.sasl.mechanism",
      "target.cluster.sasl.jaas.config",
      "target.cluster.sasl.username",
      "target.cluster.sasl.password",
      "ui.target_sasl_username",
      "ui.target_sasl_password",
    ])
      delete normalized[key];
  }

  if (usesSsl) {
    if (applyDefaults) {
      normalized["target.cluster.ssl.truststore.type"] ??= "JKS";
      normalized["ui.use_mtls"] ||= "true";
      normalized["target.cluster.ssl.endpoint.identification.algorithm"] ??= "https";
      if (normalized["ui.use_mtls"] === "true")
        normalized["target.cluster.ssl.keystore.type"] ??= "JKS";
    }
  } else {
    for (const key of [
      "target.cluster.ssl.truststore.location",
      "target.cluster.ssl.truststore.password",
      "target.cluster.ssl.truststore.type",
      "ui.use_mtls",
      "target.cluster.ssl.endpoint.identification.algorithm",
    ])
      delete normalized[key];
  }

  if (!usesSsl || normalized["ui.use_mtls"] !== "true") {
    for (const key of [
      "target.cluster.ssl.keystore.location",
      "target.cluster.ssl.keystore.type",
      "target.cluster.ssl.keystore.password",
      "target.cluster.ssl.key.password",
    ])
      delete normalized[key];
  }
  return normalized;
}

export function stripRemovedKafkaConfiguration(config: Readonly<Record<string, string>>) {
  return normalizeKafkaSecurityConfiguration(
    Object.fromEntries(Object.entries(config).filter(([key]) => !REMOVED_KEYS.has(key)))
  );
}

export function splitKafkaSecrets(config: Readonly<Record<string, string>>) {
  const settings = { ...config };
  const retainedSecrets: Partial<Record<CdcKafkaSecretKey, string>> = {};
  for (const key of CDC_KAFKA_SECRET_KEYS) {
    const value =
      settings[key] ||
      (key === "target.cluster.sasl.password" ? settings["ui.target_sasl_password"] : undefined);
    if (value) retainedSecrets[key] = value;
    delete settings[key];
  }
  delete settings["ui.target_sasl_password"];
  return { settings, retainedSecrets };
}
