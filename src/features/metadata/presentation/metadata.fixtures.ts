import type {
  MetadataCategory,
  MetadataGroup,
  MetadataRow,
} from "../domain/entities/metadata-catalog";

const makeCategories = (groupId: string, names: readonly string[]): MetadataCategory[] =>
  names.map((name) => ({ id: `${groupId}-category-${slug(name)}`, name }));

const makeRows = (
  groupId: string,
  rows: readonly (readonly [metric: string, identifier: string, technology: string])[]
): MetadataRow[] =>
  rows.map(([metric, identifier, technology]) => ({
    id: `${groupId}--${slug(identifier)}`,
    vendor: metric.endsWith(` ${technology}`)
      ? metric.slice(0, -` ${technology}`.length)
      : metric,
    identifier,
    metric,
    technology,
  }));

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const METADATA_GROUPS: MetadataGroup[] = [
  {
    id: "pm-ran",
    name: "PM RAN",
    categories: makeCategories("pm-ran", [
      "Cell Availability",
      "Cell Configuration",
      "Radio Parameters",
      "RAN Inventory",
      "RAN Performance",
      "Site Configuration",
      "Transport Parameters",
      "4G Performance",
      "5G Performance",
    ]),
    rows: makeRows("pm-ran", [
      ["Huawei 4G", "huawei_4g", "4G"],
      ["Huawei 5G", "huawei_5g", "5G"],
      ["Ericsson 4G", "ericsson_4g", "4G"],
      ["Ericsson 5G", "ericsson_5g", "5G"],
      ["ZTE 4G", "zte_4g", "4G"],
      ["ZTE 5G", "zte_5g", "5G"],
      ["Nokia 4G", "nokia_4g", "4G"],
      ["Nokia 5G", "nokia_5g", "5G"],
      ["Samsung 4G", "samsung_4g", "4G"],
    ]),
  },
  {
    id: "pm-core",
    name: "PM CORE",
    categories: makeCategories("pm-core", [
      "Core Network Inventory",
      "AMF",
      "AUSF",
      "CHF",
      "HSS",
      "IMS",
      "MME",
      "NRF",
      "NSSF",
      "OCS",
      "PCF",
      "PCRF",
      "PGW",
      "SCP",
      "SGW",
      "SMF",
      "SMSC",
      "SPR",
      "UDM",
      "UDR",
      "UPF",
      "Subscriber Management",
      "Charging",
      "Signalling",
      "Core Performance",
      "Session Management",
      "System Health",
      "Virtual EPC",
      "Network Functions",
    ]),
    rows: makeRows("pm-core", [
      ["Core Network Inventory", "core_network_inventory", "Core"],
      ["AMF", "amf", "5G Core"],
      ["AUSF", "ausf", "5G Core"],
      ["CHF", "chf", "5G Core"],
      ["HSS", "hss", "4G Core"],
      ["IMS", "ims", "Core"],
      ["MME", "mme", "4G Core"],
      ["NRF", "nrf", "5G Core"],
      ["NSSF", "nssf", "5G Core"],
      ["OCS", "ocs", "Core"],
      ["PCF", "pcf", "5G Core"],
      ["PCRF", "pcrf", "4G Core"],
      ["PGW", "pgw", "4G Core"],
      ["SCP", "scp", "5G Core"],
    ]),
  },
  {
    id: "syslog-core",
    name: "Syslog Core",
    categories: makeCategories("syslog-core", [
      "Authentication Logs",
      "Network Events",
      "System Health",
    ]),
    rows: makeRows("syslog-core", [
      ["Authentication Logs", "authentication_logs", "Core"],
      ["Network Events", "network_events", "Core"],
      ["System Health", "system_health", "Core"],
      ["Application Events", "application_events", "Core"],
      ["Audit Logs", "audit_logs", "Core"],
      ["Connection Logs", "connection_logs", "Core"],
      ["Error Logs", "error_logs", "Core"],
      ["Message Queue", "message_queue", "Core"],
      ["Service Status", "service_status", "Core"],
      ["System Events", "system_events", "Core"],
      ["Traffic Logs", "traffic_logs", "Core"],
    ]),
  },
];
