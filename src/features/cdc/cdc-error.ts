export type TCdcErrorDetails = {
  title: string;
  issues: string[];
};

export type TCdcConfigStepMap = Record<string, string>;

export const SOURCE_CONFIG_STEPS: TCdcConfigStepMap = {
  "connector.class": "Step 1 — Connector Identity",
  "tasks.max": "Step 1 — Connector Identity",
  "database.hostname": "Step 2 — Database Connection",
  "database.port": "Step 2 — Database Connection",
  "database.user": "Step 2 — Database Connection",
  "database.password": "Step 2 — Database Connection",
  "database.dbname": "Step 2 — Database Connection",
  "schema.include.list": "Step 3 — Source Object Scope",
  "table.include.list": "Step 3 — Source Object Scope",
  "snapshot.include.collection.list": "Step 3 — Source Object Scope",
  "snapshot.mode": "Step 4 — CDC / Snapshot",
  "slot.name": "Step 4 — CDC / Snapshot",
  "publication.name": "Step 4 — CDC / Snapshot",
  "plugin.name": "Step 4 — CDC / Snapshot",
  "tombstones.on.delete": "Step 4 — CDC / Snapshot",
};

export const DATABASE_DESTINATION_CONFIG_STEPS: TCdcConfigStepMap = {
  "connector.class": "Step 1 — Connector Identity",
  "tasks.max": "Step 1 — Connector Identity",
  hostname: "Step 2 — Database Connection",
  port: "Step 2 — Database Connection",
  database: "Step 2 — Database Connection",
  username: "Step 2 — Database Connection",
  password: "Step 2 — Database Connection",
  topic2TableMap: "Step 3 — Target Table & Write Behaviour",
  "key.converter": "Step 3 — Target Table & Write Behaviour",
  "value.converter": "Step 3 — Target Table & Write Behaviour",
  transforms: "Step 3 — Target Table & Write Behaviour",
  "transforms.unwrap.type": "Step 3 — Target Table & Write Behaviour",
  "transforms.unwrap.delete.handling.mode": "Step 3 — Target Table & Write Behaviour",
  topics: "Step 4 — Source / Kafka Inherited",
};

export const KAFKA_DESTINATION_CONFIG_STEPS: TCdcConfigStepMap = {
  "source.connector.name": "Step 1 — Source Context",
  "source.db.type": "Step 1 — Source Context",
  "source.table.collection": "Step 1 — Source Context",
  topics: "Step 1 — Source Context",
  "connector.class": "Step 2 — Kafka Connection",
  "tasks.max": "Step 2 — Kafka Connection",
  "target.cluster.alias": "Step 2 — Kafka Connection",
  "target.cluster.bootstrap.servers": "Step 2 — Kafka Connection",
  "connect.host": "Step 2 — Kafka Connection",
  "connect.port": "Step 2 — Kafka Connection",
  "target.cluster.security.protocol": "Step 2 — Security Certificate",
  "target.cluster.sasl.mechanism": "Step 2 — Security Certificate",
  "target.cluster.sasl.username": "Step 2 — Security Certificate",
  "target.cluster.sasl.password": "Step 2 — Security Certificate",
  "target.cluster.ssl.truststore.location": "Step 2 — Security Certificate",
  "target.cluster.ssl.truststore.password": "Step 2 — Security Certificate",
  "target.cluster.ssl.truststore.type": "Step 2 — Security Certificate",
  "ui.use_mtls": "Step 2 — Security Certificate",
  "target.cluster.ssl.keystore.location": "Step 2 — Security Certificate",
  "target.cluster.ssl.keystore.type": "Step 2 — Security Certificate",
  "target.cluster.ssl.keystore.password": "Step 2 — Security Certificate",
  "target.cluster.ssl.key.password": "Step 2 — Security Certificate",
  "target.cluster.ssl.endpoint.identification.algorithm": "Step 2 — Security Certificate",
  "key.converter": "Step 3 — Output Format & Transform",
  "value.converter": "Step 3 — Output Format & Transform",
  "value.converter.schemas.enable": "Step 3 — Output Format & Transform",
};

export function getCdcCreationErrorDetails(
  error: unknown,
  fallback: string,
  stepByConfigKey: TCdcConfigStepMap = {}
): TCdcErrorDetails {
  const message = error instanceof Error ? error.message : fallback;
  const issues = message
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("Invalid value"))
    .map((issue) => formatConfigurationIssue(issue, stepByConfigKey));

  if (issues.length > 0) {
    return {
      title: "Connector configuration is invalid",
      issues,
    };
  }

  return {
    title: fallback,
    issues: [message.replace(/^Error calling downstream service:\s*/i, "")],
  };
}

function formatConfigurationIssue(issue: string, stepByConfigKey: TCdcConfigStepMap) {
  const match = issue.match(/^Invalid value .*? for configuration ([^:]+):\s*(.+)$/i);

  if (!match) return issue;

  const [, field, rawReason] = match;
  const reason = rawReason
    .replace(/Not a number of type INT/i, "must be a number")
    .replace(/Value must be non-null/i, "is required")
    .replace(/Class\s+could not be found\./i, "must contain a valid class name");

  const step = stepByConfigKey[field];

  return `${step ? `${step} · ` : ""}${field} — ${reason}`;
}
