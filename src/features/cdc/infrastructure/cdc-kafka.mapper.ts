import type { CdcKafkaDestinationDraft } from "../domain/cdc-destination";
import { CDC_KAFKA_SECRET_KEYS, type CdcKafkaSaveCommand } from "../domain/cdc-kafka";
import {
  hasKafkaMtlsConfiguration,
  CDC_KAFKA_DESTINATION_DEFAULTS,
  normalizeKafkaSecurityConfiguration,
  splitKafkaSecrets,
  stripRemovedKafkaConfiguration,
} from "../domain/cdc-kafka-security";

export function mapCdcKafkaDraft(
  requestedName: string,
  data: { readonly name?: string; readonly config: Readonly<Record<string, string>> }
): CdcKafkaDestinationDraft {
  const { settings, retainedSecrets } = splitKafkaSecrets(data.config);
  const merged: Record<string, string> = { ...CDC_KAFKA_DESTINATION_DEFAULTS, ...settings };
  merged["target.cluster.sasl.username"] ||= settings["ui.target_sasl_username"] ?? "";
  if (!merged["ui.use_mtls"] && hasKafkaMtlsConfiguration(settings)) merged["ui.use_mtls"] = "true";
  const normalized = normalizeKafkaSecurityConfiguration(merged, true);

  return {
    kind: "kafka",
    name: data.name?.trim() || requestedName.trim(),
    settings: { ...stripRemovedKafkaConfiguration(normalized), "destination.type": "kafka" },
    retainedSecrets,
  };
}

export function mapCdcKafkaSaveRequest(command: CdcKafkaSaveCommand) {
  const config: Record<string, string> = {
    ...command.settings,
    "source.db.type": command.sourceDatabaseType ?? "",
    "source.table.collection": command.sourceTable ?? "",
  };
  delete config.name;
  delete config["connect.url"];
  for (const key of CDC_KAFKA_SECRET_KEYS) {
    const intent = command.secretIntents[key];
    const value = intent.kind === "replace" ? intent.value : command.retainedSecrets?.[key];
    if (value) config[key] = value;
    else delete config[key];
  }
  return { name: command.name.trim(), config: stripRemovedKafkaConfiguration(config) };
}
