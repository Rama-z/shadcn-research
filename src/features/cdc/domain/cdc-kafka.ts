export const CDC_KAFKA_SECRET_KEYS = [
  "target.cluster.sasl.password",
  "target.cluster.ssl.truststore.password",
  "target.cluster.ssl.keystore.password",
  "target.cluster.ssl.key.password",
] as const;

export type CdcKafkaSecretKey = (typeof CDC_KAFKA_SECRET_KEYS)[number];

export type CdcKafkaSecretIntent =
  { readonly kind: "unchanged" } | { readonly kind: "replace"; readonly value: string };

export interface CdcKafkaSaveCommand {
  readonly mode: "create" | "update";
  readonly name: string;
  readonly connectUrl?: string;
  readonly settings: Readonly<Record<string, string>>;
  readonly retainedSecrets?: Readonly<Partial<Record<CdcKafkaSecretKey, string>>>;
  readonly secretIntents: Readonly<Record<CdcKafkaSecretKey, CdcKafkaSecretIntent>>;
  readonly sourceDatabaseType?: string;
  readonly sourceTable?: string;
}

export function getCdcKafkaSecretIntents(settings: Readonly<Record<string, string>>) {
  return Object.fromEntries(
    CDC_KAFKA_SECRET_KEYS.map((key) => [
      key,
      settings[key]?.trim()
        ? { kind: "replace" as const, value: settings[key] }
        : { kind: "unchanged" as const },
    ])
  ) as Record<CdcKafkaSecretKey, CdcKafkaSecretIntent>;
}
