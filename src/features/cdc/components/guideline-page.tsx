import { Button, Input } from "@/components";
import bannerBg from "@/assets/banner-background.webp";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Check,
  ChevronDown,
  Copy,
  LayoutDashboard,
  LogIn,
  MonitorCog,
  Network,
  Search,
  SearchX,
  Sun,
  Target,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { ComponentType } from "react";

type GuidelineGroup = {
  id: string;
  title: string;
  description: string;
  icon?: ComponentType<{ className?: string }>;
  badge?: {
    label: string;
    className: string;
  };
  details: GuidelineDetail[];
  query?: string;
  highlightFirstDetail?: boolean;
  showGuidanceCount?: boolean;
};

type GuidelineDetail = {
  title: string;
  description: string;
};

type ReferenceRow = {
  state: string;
  description: string;
  helper: string;
  tone?: "default" | "success" | "warning" | "error";
};

type ReferenceSection = {
  title: string;
  rows: ReferenceRow[];
};

type HighlightedTextProps = {
  text: string;
  query: string;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: HighlightedTextProps) {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) return text;

  const segments = text.split(new RegExp(`(${escapeRegExp(normalizedQuery)})`, "gi"));

  return (
    <>
      {segments.map((segment, index) => {
        const matched = segment.toLowerCase() === normalizedQuery.toLowerCase();

        if (!matched) return segment;

        return (
          <mark
            key={`${segment}-${index}`}
            className="bg-semantic-info text-semantic-info-foreground ring-semantic-info-border/30 rounded-sm px-1 font-semibold ring-1"
          >
            {segment}
          </mark>
        );
      })}
    </>
  );
}

function rowMatchesSearch(row: ReferenceRow, normalizedSearch: string) {
  return [row.state, row.description, row.helper].some((value) =>
    value.toLowerCase().includes(normalizedSearch)
  );
}

function sectionMatchesSearch(section: ReferenceSection, normalizedSearch: string) {
  return section.title.toLowerCase().includes(normalizedSearch);
}

function getReferenceBadgeClass(tone: ReferenceRow["tone"]) {
  if (tone === "success") return "bg-semantic-success text-semantic-success-foreground";
  if (tone === "warning") return "bg-semantic-warning text-semantic-warning-foreground";
  if (tone === "error") return "bg-semantic-error text-semantic-error-foreground";

  return "bg-general-secondary text-general-foreground";
}

function ReferenceSections({ sections, query }: { sections: ReferenceSection[]; query: string }) {
  return (
    <div className="space-y-6">
      {sections.map((section, sectionIndex) => (
        <section key={section.title} className="space-y-4">
          {sectionIndex > 0 && <div className="bg-general-border h-px w-full" />}
          <div className="flex items-center gap-4">
            <span className="bg-general-primary text-general-primary-foreground flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-base leading-none font-semibold">
              {sectionIndex + 1}
            </span>
            <div className="flex flex-wrap items-baseline gap-1">
              <h3 className="text-general-foreground text-base leading-6 font-semibold tracking-normal">
                <HighlightedText text={section.title} query={query} />
              </h3>
              <span className="text-general-muted-foreground text-xs leading-none tracking-[0.05px]">
                ({section.rows.length} State)
              </span>
            </div>
          </div>

          <div className="border-general-border bg-general-background overflow-x-auto rounded-xl border">
            <div className="grid min-w-[720px] grid-cols-[232px_1fr]">
              <div className="border-general-border border-b px-4 py-3 text-sm leading-5 font-medium">
                State
              </div>
              <div className="border-general-border border-b px-4 py-3 text-sm leading-5 font-medium">
                Description
              </div>
              {section.rows.map((row) => (
                <div key={`${section.title}-${row.state}`} className="contents">
                  <div className="border-general-border flex min-h-[60px] items-center border-t px-4 py-2">
                    <span
                      className={cn(
                        "inline-flex max-w-full items-center rounded-lg px-2 py-0.5 text-xs leading-4 font-medium tracking-[0.05px]",
                        getReferenceBadgeClass(row.tone)
                      )}
                    >
                      <HighlightedText text={row.state} query={query} />
                    </span>
                  </div>
                  <div className="border-general-border flex min-h-[60px] flex-col justify-center border-t px-4 py-2">
                    <p className="text-general-foreground text-sm leading-5 tracking-[0.025px]">
                      <HighlightedText text={row.description} query={query} />
                    </p>
                    <p className="text-general-muted-foreground text-xs leading-4 tracking-[0.05px]">
                      <HighlightedText text={row.helper} query={query} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

type QueryPanelProps = {
  query: string;
  searchQuery: string;
  copied: boolean;
  onCopy: () => void;
};

function QueryPanel({ query, searchQuery, copied, onCopy }: QueryPanelProps) {
  return (
    <div className="border-general-border overflow-hidden rounded-xl border">
      <div className="border-general-border flex min-h-14 items-center justify-between gap-4 border-b px-4 py-2">
        <span className="text-general-foreground text-sm leading-5 font-semibold tracking-normal">
          Query
        </span>
        <button
          type="button"
          onClick={onCopy}
          aria-label={copied ? "Query copied" : "Copy query"}
          className="border-general-border bg-card text-general-foreground hover:bg-general-secondary inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm leading-5 font-medium shadow-xs transition-colors"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="text-general-foreground max-h-[720px] overflow-auto px-4 py-3 font-mono text-sm leading-6 whitespace-pre">
        <code>
          <HighlightedText text={query} query={searchQuery} />
        </code>
      </pre>
    </div>
  );
}

const USER_GUIDES: GuidelineGroup[] = [
  {
    id: "login",
    title: "Login",
    description: "Access dashboard and session management",
    icon: LogIn,
    highlightFirstDetail: true,
    details: [
      {
        title: "Access CDC Dashboard",
        description:
          "Use the CDC Connector menu to view and manage CDC configurations from the dashboard. The page is successfully opened if the connector list appears on the screen.",
      },
      {
        title: "Session Expired / Logout",
        description:
          "A session timeout requires the user to log in again before continuing their work. Unsaved input may be lost when the session ends.",
      },
    ],
  },
  {
    id: "dashboard",
    title: "CDC Dashboard",
    description: "View, search, and monitor the list of connectors",
    icon: Cable,
    details: [
      {
        title: "View Connector List",
        description:
          "The main table displays a list of connectors along with brief information. Common columns shown include: Source, Connector Source Name, Destination Type, Connector Destination Name, Kafka Topic, Connector Status, and Action.",
      },
      {
        title: "Filter Connector",
        description:
          "Filter helps users display only certain connectors. Users can filter by status, source connector name, destination type, destination name, or topic based on available options.",
      },
      {
        title: "Search Connector",
        description:
          "Search is used to quickly find connectors based on keywords. If no results are found, the page shows a message indicating no data was found.",
      },
      {
        title: "Sorting and Pagination",
        description:
          "Sorting changes the order of data displayed in the table. Pagination helps users navigate pages when there are many connectors.",
      },
      {
        title: "Refresh Connector Status",
        description:
          "Refresh updates the list and status of connectors on the dashboard. Use refresh after actions like Run, Stop, Restart, Edit, or Delete.",
      },
      {
        title: "Loading, Empty, Error State",
        description:
          "The dashboard can show several states: loading, empty data, empty filter results, request error, or access denied. Follow the instructions in the displayed message, such as resetting filters, refreshing, logging in again, or contacting the admin.",
      },
    ],
  },
  {
    id: "source",
    title: "Source",
    description: "Create and configure source database settings",
    icon: Sun,
    details: [
      {
        title: "Create Source Flow",
        description:
          "Source is the original database that the connector will read. Choose the source type according to the database you want to connect through the dashboard.",
      },
      {
        title: "Connector Identify",
        description:
          "Connector Name serves as the connector's identity on the dashboard. Use a clear and recognizable name. The connector name must be unique.",
      },
      {
        title: "Database Connection",
        description:
          "This section is for entering the source database connection information. Run Test ensures the connection data entered is valid. Users can proceed to the next step after a successful test.",
      },
      {
        title: "Source Object Scope",
        description:
          "Object Scope defines which schema and tables the connector will process. Fill in according to the database objects to be used in the CDC configuration.",
      },
      {
        title: "CDC Snapshot",
        description:
          "Snapshot Mode determines how the connector reads the initial data from the source. Choose the mode that fits your data retrieval needs on the dashboard.",
      },
      {
        title: "Kafka",
        description: "Prefix will be used by Debezium to create the Kafka topic name.",
      },
      {
        title: "Review Source Configuration",
        description:
          "Review helps users verify the source configuration before creation. Check every detail carefully because incorrect settings can cause the connector to fail.",
      },
      {
        title: "Source Validation",
        description:
          "Validation helps users identify fields that are incomplete or incorrectly formatted. Examples include required fields left empty, invalid ports, duplicate connector names, or failed connection tests.",
      },
      {
        title: "Optional / Advanced Field",
        description:
          "Optional fields can be used for additional configuration needs. If unsure, use the default value or leave it empty if the dashboard allows.",
      },
      {
        title: "Back / Cancel Create Source",
        description:
          "Back lets you review or change inputs from the previous step. Cancel closes the form. Unsaved data may be lost.",
      },
    ],
  },
  {
    id: "destination",
    title: "Destination",
    description: "Set data destinations: database or Kafka",
    icon: Target,
    details: [
      {
        title: "Create Destination Flow",
        description:
          "Destination is the data target for the connector. Choose a destination that matches the target you want to use on the dashboard.",
      },
      {
        title: "Create Connector Destination to Database",
        description:
          "This section is for setting up the target database. Fill in all required fields so the dashboard can validate the destination connection.",
      },
      {
        title: "Database Connection",
        description:
          "This section is for entering the destination database connection details. Run Test verifies the connection data is valid. You can proceed to the next step once the test passes.",
      },
      {
        title: "Target Table & Write Behaviour",
        description:
          "This section contains fields to specify where and how CDC data is written to the target database.",
      },
      {
        title: "Source/Kafka Inherited",
        description:
          "Mapping defines the link between the selected topic and the target table. Ensure the topic, table, and schema match your needs so data routes correctly.",
      },
      {
        title: "Create Connector Destination to Kafka",
        description:
          "Add Kafka connector destination to create a Kafka destination configuration from the dashboard.",
      },
      {
        title: "Target Kafka Destination",
        description:
          "This section is for entering Kafka destination connection details. Run Test confirms the connection data is valid. You can continue after a successful test.",
      },
      {
        title: "Output Format & Transform",
        description:
          'Use this section to select the data output format. "Normal" keeps the JSON intact and creates a MirrorSourceConnector. "Flat JSON" calls an external API service to convert simplified JSON for the target Kafka cluster.',
      },
      {
        title: "Kafka Destination Security",
        description:
          "Use this step to configure authentication and encryption for the target Kafka cluster.",
      },
      {
        title: "Destination Validation",
        description:
          "Destination validation helps ensure your connection and mapping are correct. Examples: required fields missing, invalid port, destination name already used, invalid topic/table, or connection test failed.",
      },
      {
        title: "Back / Cancel Destination Flow",
        description:
          "Back lets you review or change destination inputs from the previous step. Cancel closes the form. Unsaved changes won't be applied.",
      },
    ],
  },
  {
    id: "operation",
    title: "Connector Operation",
    description: "Start, stop, and manage connectors",
    icon: MonitorCog,
    details: [
      {
        title: "Create Connector / Submit Configuration",
        description:
          "Create Connector sets up a connector configuration based on the user's input. If successful, the connector will appear in the CDC Connector table.",
      },
      {
        title: "Run Connector",
        description:
          "Run is used to start a connector that is currently stopped. The Run action is usually only available when the connector status is Stop or Stopped.",
      },
      {
        title: "Stop Connector",
        description:
          "Stop is used to halt a running connector. Make sure the selected connector is correct before stopping it.",
      },
      {
        title: "Restart Connector",
        description:
          "Restart lets you restart a connector from the dashboard. During the restart, the connector's status may temporarily change until the process completes.",
      },
      {
        title: "Edit Connector",
        description:
          "Edit Connector allows you to update an existing connector's configuration. Some changes may require a restart to apply the new settings.",
      },
      {
        title: "Delete Connector",
        description:
          "Delete Connector removes a connector from the dashboard list. Confirm the connector name in the confirmation message matches the one you want to delete.",
      },
      {
        title: "Status Definition",
        description:
          "Status shows the current condition of the connector. Examples include Running, Stopped, Error, Creating, Updating, Restarting, Deleting, or Unknown.",
      },
      {
        title: "Action Availability",
        description:
          "Available actions depend on the connector's status and your account permissions. If an action is disabled, the connector might be in a state that doesn't support it.",
      },
      {
        title: "Confirmation Modal",
        description:
          "The confirmation modal helps prevent accidental actions. Always verify the connector name before performing important actions like Stop, Restart, or Delete.",
      },
      {
        title: "Toast / Notification",
        description:
          "Notifications inform you if an action succeeded, failed, or needs your attention. Use these messages as guidance for your next steps.",
      },
    ],
  },
  {
    id: "verification",
    title: "Verification",
    description: "Ensure action results are accurate",
    icon: CheckCircle2,
    details: [
      {
        title: "After Create Success",
        description:
          "Once the connector is created, it will appear in the dashboard table. Check the name, source, destination, topic, and status to ensure the configuration matches the input.",
      },
      {
        title: "After Update Success",
        description:
          "After saving changes successfully, the dashboard shows the latest configuration. If a success message appears, the user can proceed to the next action as needed.",
      },
      {
        title: "After Operation Action",
        description:
          "Verify the action by checking status changes or data updates in the dashboard table. If the action fails, read the displayed error message.",
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    description: "Handle common errors and issues",
    icon: AlertTriangle,
    details: [
      {
        title: "Form Validation Error",
        description:
          "Validation errors occur when input is incomplete or formatted incorrectly. Correct the specified fields before proceeding to the next step.",
      },
      {
        title: "Create or Update Failed",
        description:
          "Create or update can fail if there are invalid inputs or if the saving process is unsuccessful. Use the error messages on the dashboard to identify what needs fixing.",
      },
      {
        title: "Action Failed",
        description:
          "Action failed means the dashboard couldn't complete the selected action. Check the error message and latest status before retrying.",
      },
      {
        title: "No Data / Empty Result",
        description:
          "Sorting changes the order of data shown in the table. Pagination helps users browse pages when many connectors exist.",
      },
      {
        title: "Error Detail from Dashboard",
        description:
          "Error details help users understand why a connector has issues based on dashboard info. Use these details when asking admin or support for help.",
      },
      {
        title: "Permission Issue",
        description:
          "Access rights determine which menus and actions a user can use. If needed features are missing, ask admin to check access rights.",
      },
    ],
  },
];

const DATABASE_IMPLEMENTATION_QUERIES = {
  postgresql: `-- Prerequisite engine

ALTER SYSTEM SET wal_level = 'logical';

ALTER SYSTEM SET max_wal_senders = 10;

ALTER SYSTEM SET max_replication_slots = 10;

SHOW wal_level;

-- Source

CREATE ROLE cdc WITH REPLICATION LOGIN PASSWORD '<password>';

GRANT CONNECT ON DATABASE <source_db> TO cdc;

GRANT USAGE ON SCHEMA <schema_name> TO cdc;

GRANT SELECT ON ALL TABLES IN SCHEMA <schema_name> TO cdc;

ALTER TABLE <schema_name>.<table_name> REPLICA IDENTITY FULL;

CREATE PUBLICATION <publication_name> FOR TABLE <schema_name>.<table_name>;

-- Sink

CREATE USER <sink_user> WITH PASSWORD '<password>';

CREATE SCHEMA IF NOT EXISTS <target_schema>;

GRANT CONNECT ON DATABASE <target_db> TO <sink_user>;

GRANT USAGE ON SCHEMA <target_schema> TO <sink_user>;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA <target_schema> TO <sink_user>;`,
  citus: `-- Jalankan/validasi pada node Citus yang relevan

ALTER SYSTEM SET wal_level = 'logical';

SHOW wal_level; CREATE EXTENSION IF NOT EXISTS citus;

SELECT * FROM pg_extension WHERE extname = 'citus';

-- Source

CREATE ROLE cdc WITH REPLICATION LOGIN PASSWORD '<password>';

GRANT CONNECT ON DATABASE <source_db> TO cdc;

GRANT USAGE ON SCHEMA <schema_name> TO cdc;

GRANT SELECT ON ALL TABLES IN SCHEMA <schema_name> TO cdc;

ALTER TABLE <schema_name>.<table_name> REPLICA IDENTITY FULL;

CREATE PUBLICATION <publication_name> FOR TABLE <schema_name>.<table_name>;

-- Sink distributed table

CREATE SCHEMA IF NOT EXISTS <target_schema>;

GRANT USAGE ON SCHEMA <target_schema> TO <sink_user>;

SELECT create_distributed_table('<target_schema>.<table_name>', '<distribution_column>');

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <target_schema>.<table_name> TO <sink_user>;`,
  mysql: `-- Prerequisite source

SHOW VARIABLES LIKE 'log_bin';

SHOW VARIABLES LIKE 'binlog_format';

SHOW VARIABLES LIKE 'binlog_row_image';

SET GLOBAL binlog_format = 'ROW';

SET GLOBAL binlog_row_image = 'FULL';

-- Source user

CREATE USER 'cdc_user'@'%' IDENTIFIED BY '<password>';
GRANT SELECT, RELOAD, SHOW DATABASES, REPLICATION SLAVE, REPLICATION CLIENT ON *.* TO 'cdc_user'@'%';

FLUSH PRIVILEGES;

-- Sink user

CREATE USER 'sink_user'@'%' IDENTIFIED BY '<password>';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER ON <sink_db>.* TO 'sink_user'@'%';`,
  mariadb: `-- Prerequisite source

SHOW VARIABLES LIKE 'log_bin';

SHOW VARIABLES LIKE 'binlog_format';

SHOW VARIABLES LIKE 'binlog_row_image';

SET GLOBAL binlog_format = 'ROW';

SET GLOBAL binlog_row_image = 'FULL';

-- Source user

CREATE USER 'cdc_user'@'%' IDENTIFIED BY '<password>';
GRANT SELECT, RELOAD, SHOW DATABASES, REPLICATION SLAVE, REPLICATION CLIENT ON *.* TO 'cdc_user'@'%';

FLUSH PRIVILEGES;

-- Sink user

CREATE USER 'sink_user'@'%' IDENTIFIED BY '<password>';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER ON <sink_db>.* TO 'sink_user'@'%';`,
  sqlServer: `-- Prerequisite source

SELECT servicename, status_desc FROM sys.dm_server_services WHERE servicename LIKE 'SQL Server Agent%';

USE <source_db>;

EXEC sys.sp_cdc_enable_db;

EXEC sys.sp_cdc_enable_table @source_schema = N'<schema_name>', @source_name = N'<table_name>', @role_name = NULL, @supports_net_changes = 1;

SELECT name, is_cdc_enabled FROM sys.databases WHERE name = DB_NAME();

SELECT name, is_tracked_by_cdc FROM sys.tables WHERE name = '<table_name>';

-- Source user

CREATE LOGIN cdc_user WITH PASSWORD = '<password>';

CREATE USER cdc_user FOR LOGIN cdc_user;

GRANT SELECT ON <schema_name>.<table_name> TO cdc_user;

GRANT SELECT ON SCHEMA::cdc TO cdc_user;

ALTER ROLE db_datareader ADD MEMBER cdc_user;

-- Sink user

CREATE LOGIN sink_user WITH PASSWORD = '<password>';

CREATE USER sink_user FOR LOGIN sink_user;

ALTER ROLE db_datareader ADD MEMBER sink_user;

ALTER ROLE db_datawriter ADD MEMBER sink_user;

ALTER ROLE db_ddladmin ADD MEMBER sink_user;`,
  oracle: `-- Prerequisite database, jalankan sebagai sysdba bila diperlukan

SELECT LOG_MODE FROM V$DATABASE;

-- Jika masih NOARCHIVELOG, lakukan pada maintenance window:

-- SHUTDOWN IMMEDIATE;

-- STARTUP MOUNT;

-- ALTER DATABASE ARCHIVELOG;

-- ALTER DATABASE OPEN;

ALTER DATABASE ADD SUPPLEMENTAL LOG DATA;

ALTER DATABASE FORCE LOGGING;

SELECT SUPPLEMENTAL_LOG_DATA_MIN, FORCE_LOGGING FROM V$DATABASE;

-- Source LogMiner user, contoh CDB root

ALTER SESSION SET CONTAINER = CDB$ROOT;

CREATE USER C##DBZ IDENTIFIED BY "<password>" CONTAINER=ALL;

GRANT CREATE SESSION, SET CONTAINER, LOGMINING TO C##DBZ CONTAINER=ALL;

GRANT SELECT_CATALOG_ROLE, EXECUTE_CATALOG_ROLE TO C##DBZ CONTAINER=ALL;

GRANT SELECT ANY TRANSACTION, SELECT ANY TABLE TO C##DBZ CONTAINER=ALL;

GRANT FLASHBACK ANY TABLE TO C##DBZ CONTAINER=ALL;

-- Table-level supplemental logging

ALTER TABLE <schema_name>.<table_name> ADD SUPPLEMENTAL LOG DATA (ALL) COLUMNS;

GRANT SELECT ON <schema_name>.<table_name> TO C##DBZ;

-- Sink user/schema

CREATE USER <sink_user> IDENTIFIED BY "<password>";

GRANT CREATE SESSION TO <sink_user>;

GRANT SELECT, INSERT, UPDATE, DELETE ON <target_schema>.<target_table> TO <sink_user>;`,
  clickhouse: `-- Sink user dan database

CREATE USER <sink_user> IDENTIFIED WITH sha256_password BY '<password>';

CREATE DATABASE IF NOT EXISTS <sink_db>;

GRANT SHOW TABLES, CREATE TABLE ON <sink_db>.* TO <sink_user>;

GRANT SELECT, INSERT, UPDATE, DELETE ON <sink_db>.* TO <sink_user>;

SHOW GRANTS FOR <sink_user>;

-- Contoh table histori event CDC

CREATE TABLE <sink_db>.<table_name>(id UInt64, action_code LowCardinality(String), action String MATERIALIZED multiIf(action_code = 'c', 'create', action_code = 'u', 'update', action_code = 'd', 'delete', action_code = 'r', 'read', ''), is_deleted UInt8 MATERIALIZED (action_code = 'd'), event_ts Int64) ENGINE = MergeTree ORDER BY id;`,
} as const;

const IMPLEMENTATION_GUIDES: GuidelineGroup[] = [
  {
    id: "postgresql",
    title: "PostgreSQL",
    description:
      "PostgreSQL is divided into engine prerequisite, source configuration, and sink configuration",
    badge: { label: "PG", className: "bg-[#172554]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.postgresql,
    showGuidanceCount: false,
    details: [
      {
        title: "Engine Prerequisite",
        description: "Review the PostgreSQL engine requirements before creating a CDC connector.",
      },
      {
        title: "Source Configuration",
        description: "Configure the PostgreSQL source settings used to capture database changes.",
      },
      {
        title: "Sink Configuration",
        description: "Configure the sink settings used to deliver captured changes to the target.",
      },
    ],
  },
  {
    id: "citus",
    title: "Citus",
    description:
      "Citus still follows the principles of PostgreSQL, but the CDC configuration must be consistent across the relevant nodes. The most common mistake is to simply change the coordinator.",
    badge: { label: "CT", className: "bg-[#0f9d95]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.citus,
    showGuidanceCount: false,
    details: [
      {
        title: "Cluster Consistency",
        description:
          "Keep the CDC configuration consistent across the relevant Citus nodes instead of changing only the coordinator.",
      },
    ],
  },
  {
    id: "mysql",
    title: "MySQL",
    description:
      "MySQL source requires row-based binlogs for a complete CDC event. Sinks require write rights and DDL if the connector is allowed to create/modify tables.",
    badge: { label: "MY", className: "bg-[#2563eb]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.mysql,
    showGuidanceCount: false,
    details: [
      {
        title: "Source Prerequisite",
        description: "Use row-based binary logs so the source can produce complete CDC events.",
      },
      {
        title: "Sink Permission",
        description:
          "Grant write rights and DDL privileges when the connector must create or modify destination tables.",
      },
    ],
  },
  {
    id: "mariadb",
    title: "MariaDB",
    description:
      "MariaDB is similar to MySQL. Version validation because some variables and privileges can differ between versions.",
    badge: { label: "MA", className: "bg-[#a855f7]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.mariadb,
    showGuidanceCount: false,
    details: [
      {
        title: "Version Validation",
        description:
          "Validate the required variables and privileges against the MariaDB version in use.",
      },
    ],
  },
  {
    id: "sql-server",
    title: "SQL Server",
    description:
      "SQL Server CDC is enabled on databases and tables. Make sure SQL Server Agent and CDC jobs are running.",
    badge: { label: "SS", className: "bg-[#ef4444]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.sqlServer,
    showGuidanceCount: false,
    details: [
      {
        title: "CDC Prerequisite",
        description:
          "Enable CDC on the required databases and tables, then make sure SQL Server Agent and CDC jobs are running.",
      },
    ],
  },
  {
    id: "oracle",
    title: "Oracle",
    description:
      "Oracle is the most sensitive because it is related to ARCHIVELOG, supplemental logging, CDB/PDB, LogMiner, and uppercase identifiers.",
    badge: { label: "OR", className: "bg-[#ec4899]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.oracle,
    showGuidanceCount: false,
    details: [
      {
        title: "Oracle Prerequisite",
        description:
          "Review ARCHIVELOG, supplemental logging, CDB/PDB, LogMiner, and uppercase identifier requirements before configuration.",
      },
    ],
  },
  {
    id: "clickhouse",
    title: "ClickHouse",
    description:
      "ClickHouse in this document is positioned as a sink. The focus is on users, databases, table engines, ORDER BY, and history/current state strategies.",
    badge: { label: "CH", className: "bg-[#f97316]" },
    query: DATABASE_IMPLEMENTATION_QUERIES.clickhouse,
    showGuidanceCount: false,
    details: [
      {
        title: "Sink Configuration",
        description:
          "Configure users, databases, table engines, ORDER BY, and the strategy for keeping history or current state.",
      },
    ],
  },
];

const FIELD_REFERENCES: GuidelineGroup[] = [
  {
    id: "dashboard-cdc",
    title: "Dashboard CDC",
    description: "Connector table columns, filters, status, and dashboard controls",
    icon: LayoutDashboard,
    details: [
      {
        title: "Source",
        description: "Shows the source database type or source connector origin.",
      },
      {
        title: "Connector Source Name",
        description: "Displays the source connector name used to identify the CDC source.",
      },
      {
        title: "Destination Type",
        description: "Shows whether the connector writes to a database destination or Kafka.",
      },
      {
        title: "Connector Destination Name",
        description: "Displays the destination connector or target name configured by the user.",
      },
      {
        title: "Kafka Topic",
        description: "Shows the topic used to route CDC data from source to destination.",
      },
      {
        title: "Connector Status",
        description: "Shows the latest connector state such as Running, Stopped, or Error.",
      },
      {
        title: "Action",
        description: "Provides available connector actions based on status and user permission.",
      },
      {
        title: "Status Filter",
        description: "Narrows the table to connectors with a selected operational status.",
      },
      {
        title: "Source Filter",
        description: "Filters connector rows by source connector name or source type.",
      },
      {
        title: "Destination Type Filter",
        description: "Filters connector rows by destination target type.",
      },
      {
        title: "Destination Name Filter",
        description: "Filters connector rows by destination connector or target name.",
      },
      {
        title: "Topic Filter",
        description: "Filters connector rows by Kafka topic value.",
      },
      {
        title: "Search Keyword",
        description: "Searches connector data by the keyword submitted from the search field.",
      },
      {
        title: "Sort Source",
        description: "Changes row order based on source column values.",
      },
      {
        title: "Sort Destination",
        description: "Changes row order based on destination column values.",
      },
      {
        title: "Sort Topic",
        description: "Changes row order based on Kafka topic column values.",
      },
      {
        title: "Pagination",
        description: "Moves through connector table pages when the dataset is long.",
      },
      {
        title: "Refresh",
        description: "Reloads the dashboard table and retrieves the latest connector status.",
      },
      {
        title: "Empty State",
        description: "Appears when no connector data is available.",
      },
      {
        title: "Error State",
        description: "Appears when the dashboard cannot load connector data.",
      },
      {
        title: "Access Denied",
        description: "Appears when the current account has no permission for the requested data.",
      },
    ],
  },
  {
    id: "source-fields",
    title: "Source",
    description: "Source database identity, connection, scope, snapshot, and topic fields",
    icon: Sun,
    details: [
      {
        title: "Database Type",
        description: "Selects the source database engine to be read by CDC.",
      },
      {
        title: "Connector Name",
        description: "A unique source connector name shown in monitoring and dashboard tables.",
      },
      {
        title: "Task Max",
        description: "Sets the maximum task count for the source connector.",
      },
      {
        title: "Database Hostname",
        description: "The host address or IP of the source database.",
      },
      {
        title: "Database Port",
        description: "The source database port used for CDC connection.",
      },
      {
        title: "Database Username",
        description: "The database account used by the source connector.",
      },
      {
        title: "Database Password",
        description: "The password paired with the source database username.",
      },
      {
        title: "Database Name",
        description: "The source database or service name used by CDC.",
      },
      {
        title: "Schema Include List",
        description: "The schemas included in the CDC capture scope.",
      },
      {
        title: "Table Include List",
        description: "The tables whose data changes will be captured.",
      },
      {
        title: "Snapshot Include Collection List",
        description: "Limits which tables are included during the initial snapshot.",
      },
      {
        title: "Snapshot Mode",
        description: "Controls how existing data is captured before streaming changes.",
      },
      {
        title: "Publication Name",
        description: "Defines the PostgreSQL publication used by CDC.",
      },
      {
        title: "Slot Name",
        description: "Defines the replication slot used to track read position.",
      },
      {
        title: "Plugin Name",
        description: "Selects the logical decoding plugin such as pgoutput.",
      },
      {
        title: "Tombstones On Delete",
        description: "Controls whether delete events emit tombstone records.",
      },
      {
        title: "Topic Prefix",
        description: "Sets the Kafka topic prefix generated by Debezium.",
      },
      {
        title: "Generated Topic Preview",
        description: "Previews the topic name built from prefix, schema, and table.",
      },
      {
        title: "Run Test",
        description: "Validates that the source database connection can be reached.",
      },
      {
        title: "Review Configuration",
        description: "Lets the user verify all source inputs before submitting.",
      },
    ],
  },
  {
    id: "destination-fields",
    title: "Destination",
    description:
      "Destination database mapping, write behavior, inherited source, and transform fields",
    icon: Target,
    details: [
      {
        title: "Choose Source Name",
        description: "Selects the existing source connector used by this destination.",
      },
      {
        title: "Destination Type",
        description: "Chooses whether CDC data is written to a database or Kafka.",
      },
      {
        title: "Database Type",
        description: "Selects the target database engine.",
      },
      {
        title: "Destination Connector Name",
        description: "A unique destination connector name for monitoring and actions.",
      },
      {
        title: "Task Max",
        description: "Sets the maximum task count for the destination connector.",
      },
      {
        title: "Database Host",
        description: "The target database host address or IP.",
      },
      {
        title: "Database Port",
        description: "The target database port used by the connector.",
      },
      {
        title: "Database Name",
        description: "The target database or service name.",
      },
      {
        title: "Username",
        description: "The destination database user used to write CDC data.",
      },
      {
        title: "Password",
        description: "The credential paired with the destination database username.",
      },
      {
        title: "Schema",
        description: "The destination schema or owner used by the target table.",
      },
      {
        title: "Target Table Name",
        description: "The table that receives records from the source topic.",
      },
      {
        title: "Primary Key Fields",
        description: "The key columns used to identify inserts, updates, and deletes.",
      },
      {
        title: "Insert Mode",
        description: "Controls whether destination writes use insert, upsert, or update.",
      },
      {
        title: "Schema Evolution",
        description: "Controls whether target schema changes are handled automatically.",
      },
      {
        title: "Primary Key Mode",
        description: "Defines where the connector reads primary key data from.",
      },
      {
        title: "Delete Enabled",
        description: "Controls whether source deletes are applied to the destination database.",
      },
      {
        title: "Batch Size",
        description: "Sets how many records are processed in one write batch.",
      },
      {
        title: "DB Destination Transform Mode",
        description: "Sets the transform mode used before writing to the database.",
      },
      {
        title: "Delete Tombstone Handling",
        description: "Controls how tombstone or null Kafka messages are handled.",
      },
      {
        title: "Key Converter",
        description: "Defines the converter used to read Kafka message keys.",
      },
      {
        title: "Converter",
        description: "Defines the converter used to read Kafka message values.",
      },
      {
        title: "Source Connector Name",
        description: "Inherited source connector name shown for destination context.",
      },
      {
        title: "Source Table / Collection",
        description: "Inherited source table or collection selected for routing.",
      },
      {
        title: "Source Topic",
        description: "The Kafka topic selected as input for the destination.",
      },
    ],
  },
  {
    id: "sink-kafka-fields",
    title: "Sink Kafka",
    description: "Kafka target connection, replication, and advanced sink settings",
    icon: Network,
    details: [
      {
        title: "Destination Target Name",
        description: "A readable name for the Kafka destination target.",
      },
      {
        title: "Connector Name",
        description: "The Kafka connector name created for this sink configuration.",
      },
      {
        title: "Kafka Connect Host",
        description: "The host address of the Kafka Connect service.",
      },
      {
        title: "Kafka Connect Port",
        description: "The port exposed by Kafka Connect.",
      },
      {
        title: "Target Cluster Alias",
        description: "The alias used to identify the target Kafka cluster.",
      },
    ],
  },
  {
    id: "connector-operation-fields",
    title: "Connector Operation",
    description: "Operational actions and availability references",
    icon: MonitorCog,
    details: [
      {
        title: "Run",
        description: "Starts a stopped connector when the action is available.",
      },
      {
        title: "Stop",
        description: "Stops a running connector after user confirmation.",
      },
      {
        title: "Restart",
        description: "Restarts the selected connector and refreshes its status.",
      },
      {
        title: "Edit",
        description: "Opens the connector configuration for updates.",
      },
      {
        title: "Delete",
        description: "Removes the selected connector after confirmation.",
      },
    ],
  },
  {
    id: "reference-troubleshooting",
    title: "Troubleshooting",
    description: "Common validation, empty, permission, and connection issue references",
    icon: AlertTriangle,
    details: [
      {
        title: "Validation Error",
        description: "Appears when required fields are empty or values do not match the format.",
      },
      {
        title: "Connection Test Failed",
        description:
          "Appears when source, database, or Kafka connection settings cannot be reached.",
      },
      {
        title: "No Data / Empty Result",
        description: "Appears when filters or search return no connector data.",
      },
      {
        title: "Permission Issue",
        description: "Appears when the current account cannot access a menu, field, or action.",
      },
      {
        title: "Action Failed",
        description: "Appears when a connector operation cannot be completed by the dashboard.",
      },
    ],
  },
];

const REFERENCE_SECTIONS_BY_ID: Record<string, ReferenceSection[]> = {
  "dashboard-cdc": [
    {
      title: "Connector Status",
      rows: [
        {
          state: "Running",
          tone: "success",
          description: "The connector is active and running processes as configured.",
          helper: "Use to see which connectors are currently running.",
        },
        {
          state: "Stopped / Stop",
          description: "The connector is stopped and not running any processes.",
          helper: "Use to see which connectors are currently running.",
        },
        {
          state: "Error / Failed",
          tone: "error",
          description:
            "The connector has an issue and needs checking via error info on the dashboard.",
          helper: "Use when the connector is not functioning properly.",
        },
        {
          state: "Creating",
          tone: "warning",
          description: "The connector is being created by the dashboard.",
          helper: "Wait for the process to complete before starting another action.",
        },
        {
          state: "Updating",
          tone: "warning",
          description: "The connector configuration is being updated.",
          helper: "Wait for the process to complete before starting another action.",
        },
        {
          state: "Restarting",
          tone: "warning",
          description: "The connector is restarting.",
          helper: "Wait until the status changes to Running, Stopped, or Error.",
        },
        {
          state: "Deleting",
          tone: "warning",
          description: "The connector is being deleted.",
          helper: "Wait until the real connector disappears from the table or the status changes.",
        },
        {
          state: "Unknown",
          tone: "warning",
          description: "The dashboard cannot read the latest connector status yet.",
          helper: "Use Refresh or open details to see additional information.",
        },
      ],
    },
    {
      title: "Action",
      rows: [
        {
          state: "Detail",
          description: "Open full connector information.",
          helper: "Use to see which connectors are currently running.",
        },
        {
          state: "Edit",
          description:
            "Change connector, source, or destination configuration according to access rights.",
          helper: "Use to identify connectors that need to be restarted if necessary.",
        },
        {
          state: "Run",
          description: "Start the stopped connector.",
          helper: "Use when the connector is not functioning properly.",
        },
        {
          state: "Stop",
          description: "Stop the running connector.",
          helper: "Wait for the process to complete before starting another action.",
        },
        {
          state: "Restart",
          description: "Restart connector from the dashboard.",
          helper: "Wait for the process to finish before taking the next action.",
        },
        {
          state: "Delete",
          description: "Remove connector from the dashboard list.",
          helper: "Wait until the status changes to Running, Stopped, or Error.",
        },
      ],
    },
    {
      title: "Filter Field",
      rows: [
        {
          state: "Status",
          description: "Filter the connector list by status.",
          helper: "Use to focus on connectors with Running, Stopped, Error, or other statuses.",
        },
        {
          state: "Connector Source Name",
          description: "Filter the list by source connector name.",
          helper: "Use when you know the source name you want to find.",
        },
        {
          state: "Destination Type",
          description: "Filter the list by destination type.",
          helper: "Use to view connectors targeting a specific database or Kafka.",
        },
        {
          state: "Connector Destination Name",
          description: "Filter the list by destination connector name.",
          helper: "Use when you know the destination you want to find.",
        },
        {
          state: "Topic Kafka",
          description: "Filter the list by topics recorded on the dashboard.",
          helper: "Use when searching for connectors that use a specific topic.",
        },
      ],
    },
    {
      title: "Export Format",
      rows: [
        {
          state: "XLSX",
          description: "Download the connector list in Excel format.",
          helper:
            "Use this if you need to open or continue working with the data in a spreadsheet.",
        },
        {
          state: "CSV",
          description: "Download the connector list in comma-separated values format.",
          helper: "Use this if you need to open the data in another tool that supports CSV.",
        },
      ],
    },
  ],
  "source-fields": [
    {
      title: "Configuration Type",
      rows: [
        {
          state: "Source Configuration",
          description: "Create a source connector with standard configuration.",
          helper: "Use for source flows that follow the dashboard's standard configuration.",
        },
        {
          state: "Source Configuration Flat JSON",
          description: "Create a source connector with flattened data output.",
          helper: "Use if the dashboard requires flat JSON output.",
        },
      ],
    },
    {
      title: "Database Type",
      rows: [
        {
          state: "PostgreSQL / Citus DB",
          description: "Source comes from a PostgreSQL or Citus DB database.",
          helper: "Select if the source database used is PostgreSQL or Citus DB.",
        },
        {
          state: "MySQL",
          description: "Source comes from a MySQL database.",
          helper: "Select if the source database used is MySQL.",
        },
        {
          state: "MariaDB",
          description: "Source comes from a MariaDB database.",
          helper: "Select if the source database used is MariaDB.",
        },
        {
          state: "SQL Server",
          description: "Source comes from a Microsoft SQL Server database.",
          helper: "Select if the source database used is SQL Server.",
        },
        {
          state: "Oracle",
          description: "Source comes from an Oracle database.",
          helper: "Select if the source database used is Oracle.",
        },
      ],
    },
    {
      title: "Snapshot Mode",
      rows: [
        {
          state: "initial",
          description:
            "The connector first fetches initial data, then continues with subsequent changes.",
          helper:
            "Use this when existing data needs to be loaded when the connector is first created.",
        },
        {
          state: "initial_only",
          description:
            "The connector only fetches initial data according to the snapshot configuration.",
          helper:
            "Use this if you only need to fetch initial data without continuing with subsequent changes.",
        },
        {
          state: "never",
          description:
            "The connector does not fetch initial data and only processes changes after it starts running.",
          helper: "Use this if old data does not need to be loaded from the dashboard.",
        },
      ],
    },
    {
      title: "Tombstone On Delete",
      rows: [
        {
          state: "Enabled / True",
          description:
            "The dashboard enables sending delete markers according to the connector configuration.",
          helper: "Use this if the downstream process requires a marker when data is deleted.",
        },
        {
          state: "Disabled / False",
          description: "The dashboard does not enable additional delete markers.",
          helper: "Use this if additional delete markers are not needed.",
        },
      ],
    },
    {
      title: "Run Test Result",
      rows: [
        {
          state: "Success",
          tone: "success",
          description: "Source connection successfully validated by the dashboard.",
          helper: "Proceed to the next step after a successful status.",
        },
        {
          state: "Failed",
          tone: "error",
          description: "Source connection has not been successfully validated.",
          helper: "Please recheck the connection fields marked by the dashboard before proceeding.",
        },
      ],
    },
    {
      title: "Optional Field State",
      rows: [
        {
          state: "Filled",
          description: "Optional fields filled by the user.",
          helper: "Use if the field is necessary for configuration.",
        },
        {
          state: "Empty",
          description: "Optional fields left empty.",
          helper: "Use if the field is not required and allowed by the dashboard.",
        },
      ],
    },
    {
      title: "Oracle Source Template",
      rows: [
        {
          state: "Generic Source",
          description: "Oracle configuration template for general source needs.",
          helper:
            "Use this if the configuration target does not require a special Oracle-ClickHouse template.",
        },
        {
          state: "Oracle ClickHouse",
          description: "Customized Oracle configuration template for ClickHouse purposes.",
          helper:
            "Use this if the dashboard provides this template and the selected destination is ClickHouse.",
        },
      ],
    },
    {
      title: "Decimal Handling Mode",
      rows: [
        {
          state: "double",
          description: "Decimal values are treated as floating point numbers.",
          helper: "Use this if the dashboard or destination requires float number type.",
        },
        {
          state: "precise",
          description: "Decimal values are maintained with stricter precision.",
          helper: "Use this when decimal values need to keep their precision.",
        },
      ],
    },
  ],
  "destination-fields": [
    {
      title: "Destination Type",
      rows: [
        {
          state: "Database",
          description: "Data is directed to the target database.",
          helper: "Select if the connector will send data to the destination database.",
        },
        {
          state: "Kafka / Sink Kafka",
          description: "Data is directed to the Kafka sink configuration from the dashboard.",
          helper: "Select if the dashboard is used to create the Kafka sink.",
        },
      ],
    },
    {
      title: "Database Type",
      rows: [
        {
          state: "PostgreSQL / Citus DB",
          description: "Destination uses PostgreSQL or Citus DB.",
          helper: "Select if the target database is PostgreSQL or Citus DB.",
        },
        {
          state: "MySQL",
          description: "Destination uses MySQL database.",
          helper: "Select if the target database is MySQL.",
        },
        {
          state: "MariaDB",
          description: "Destination uses MariaDB database.",
          helper: "Select if the target database is MariaDB.",
        },
        {
          state: "SQL Server",
          description: "Destination uses Microsoft SQL Server.",
          helper: "Select if the target database is SQL Server.",
        },
        {
          state: "Oracle",
          description: "Destination uses Oracle database.",
          helper: "Select if the target database is Oracle.",
        },
        {
          state: "ClickHouse",
          description: "Destination uses ClickHouse database.",
          helper: "Select if the target database is ClickHouse.",
        },
      ],
    },
    {
      title: "Insert Mode",
      rows: [
        {
          state: "insert",
          description: "New data is inserted as a new row.",
          helper: "Use if the destination process only inserts existing new data.",
        },
        {
          state: "upsert",
          description: "Data will be added or updated based on the key used.",
          helper: "Use if the destination data needs to stay current with the latest condition.",
        },
        {
          state: "update",
          description: "Existing data is updated based on the key.",
          helper: "Use if the target data already exists and only needs updating.",
        },
      ],
    },
    {
      title: "Primary Key Mode",
      rows: [
        {
          state: "none",
          description: "Does not use a special key from the dashboard configuration.",
          helper: "Use if the destination does not require a primary key from the connector.",
        },
        {
          state: "record_key",
          description: "Primary key is taken from the key in the record.",
          helper: "Use if the destination identifies the data row from the record key.",
        },
        {
          state: "record_value",
          description: "Primary key is taken from the data content in the record.",
          helper: "Use if the primary key field is in the data value.",
        },
        {
          state: "kafka",
          description: "Primary key is formed from Kafka metadata.",
          helper:
            "Use only if the destination uses Kafka metadata such as topic and partition as the key.",
        },
      ],
    },
    {
      title: "Schema Evolution",
      rows: [
        {
          state: "none",
          description: "The dashboard does not allow automatic schema changes on the destination.",
          helper: "Use if the target table structure must be manually controlled.",
        },
        {
          state: "basic",
          description: "The dashboard allows basic schema conversion according to configuration.",
          helper: "Use if the destination can adjust certain field changes.",
        },
      ],
    },
    {
      title: "Auto Create",
      rows: [
        {
          state: "Enabled / True",
          description: "The dashboard can create a destination table if it doesn't already exist.",
          helper: "Use this if the destination table can be created automatically.",
        },
        {
          state: "Disabled / False",
          description: "The dashboard does not create the destination table automatically.",
          helper: "Use this if the destination table must be prepared in advance.",
        },
      ],
    },
    {
      title: "Auto Evolve",
      rows: [
        {
          state: "Enabled / True",
          description:
            "The dashboard can adjust the table structure according to changes in certain fields.",
          helper: "Use this if field changes can be applied automatically to the destination.",
        },
        {
          state: "Disabled / False",
          description: "The dashboard does not automatically adjust the table structure.",
          helper: "Use this if table structure changes need to be controlled manually.",
        },
      ],
    },
    {
      title: "Quote Identifier",
      rows: [
        {
          state: "Enabled / True",
          description: "Schema, table, or column names are kept as originally written.",
          helper: "Object names follow the target database's default rules.",
        },
        {
          state: "Disabled / False",
          description: "Object names follow the target database's default rules.",
          helper: "Use this when there is no special requirement for naming objects.",
        },
      ],
    },
    {
      title: "ClickHouse Table Engine",
      rows: [
        {
          state: "MergeTree",
          description: "A table stores data as a sequence of rows/events.",
          helper:
            "Use this when the documentation goal emphasizes storing the history of incoming data.",
        },
        {
          state: "ReplacingMergeTree",
          description: "A table can present data versions that closely reflect the latest state.",
          helper:
            "Use this if the destination needs to display the current state based on the table configuration.",
        },
      ],
    },
  ],
  "sink-kafka-fields": [
    {
      title: "Cluster Role",
      rows: [
        {
          state: "Source Cluster",
          description: "Source cluster that is the topic origin.",
          helper: "Fill with the source cluster chosen on the dashboard.",
        },
        {
          state: "Target Cluster",
          description: "Destination cluster that will receive the topic.",
          helper: "Fill with the destination cluster chosen on the dashboard.",
        },
      ],
    },
    {
      title: "Topics",
      rows: [
        {
          state: "Single Topic",
          description: "One topic selected for Kafka sink configuration.",
          helper: "Use this if only one topic needs processing.",
        },
        {
          state: "Multiple Topics",
          description: "More than one topic selected for Kafka sink configuration.",
          helper: "Use this if multiple topics need processing in one configuration.",
        },
      ],
    },
    {
      title: "Validation",
      rows: [
        {
          state: "Name Already Exists",
          tone: "error",
          description: "Sink or connector name is already in use.",
          helper: "Use a different name before resubmitting.",
        },
        {
          state: "Invalid Cluster / Endpoint",
          tone: "error",
          description: "Cluster or endpoint information is invalid.",
          helper: "Please recheck the cluster field requested by the dashboard.",
        },
      ],
    },
  ],
  "connector-operation-fields": [
    {
      title: "Confirmation",
      rows: [
        {
          state: "Confirm",
          description: "Proceed with the selected action.",
          helper: "Click if you are sure to execute this action.",
        },
        {
          state: "Cancel",
          description: "Cancel the action and return to the previous page.",
          helper: "Click if unsure or want to review the data again.",
        },
      ],
    },
    {
      title: "Notification Type",
      rows: [
        {
          state: "Success",
          tone: "success",
          description: "Action successfully processed by the dashboard.",
          helper: "Use as an indication that the process has completed successfully.",
        },
        {
          state: "Warning",
          tone: "warning",
          description: "Dashboard shows alerts before or after an action.",
          helper: "Read the warning message before continuing the action.",
        },
        {
          state: "Error",
          tone: "error",
          description: "Action failed to process on the dashboard.",
          helper: "Read the error message and fix the input or retry the action if needed.",
        },
      ],
    },
  ],
  "reference-troubleshooting": [
    {
      title: "Notification Type",
      rows: [
        {
          state: "Required Field",
          tone: "error",
          description: "Required field is not filled.",
          helper: "Fill in the marked fields before proceeding.",
        },
        {
          state: "Invalid Format",
          tone: "error",
          description: "Input format does not meet dashboard requirements.",
          helper: "Correct the format according to the helper text or validation message.",
        },
        {
          state: "Duplicate Name",
          tone: "error",
          description: "The entered name is already in use.",
          helper: "Use a different unique name.",
        },
        {
          state: "Connection Test Failed",
          tone: "error",
          description: "Run Test was not successful.",
          helper: "Check the connection fields requested by the dashboard before trying again.",
        },
        {
          state: "Permission Denied",
          tone: "error",
          description: "Account does not have access rights to certain menus or actions.",
          helper: "Contact the admin if access is needed.",
        },
      ],
    },
  ],
};

export default function GuidelinePage() {
  const [activeTab, setActiveTab] = useState<"guide" | "reference" | "implementation">("guide");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(null);
  const [copiedQueryId, setCopiedQueryId] = useState<string | null>(null);

  const guidelineGroups =
    activeTab === "guide"
      ? USER_GUIDES
      : activeTab === "reference"
        ? FIELD_REFERENCES
        : IMPLEMENTATION_GUIDES;
  const filteredGuidelines = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return guidelineGroups
      .map((guide) => {
        const referenceSections = REFERENCE_SECTIONS_BY_ID[guide.id];

        if (!normalizedSearch) {
          return {
            ...guide,
            searchMatchedDetails: guide.details,
            searchMatchedSections: referenceSections,
          };
        }

        const headerMatches = [guide.title, guide.description, guide.query ?? ""].some((value) =>
          value.toLowerCase().includes(normalizedSearch)
        );
        const matchedSections = referenceSections
          ?.map((section) => {
            if (sectionMatchesSearch(section, normalizedSearch)) return section;

            return {
              ...section,
              rows: section.rows.filter((row) => rowMatchesSearch(row, normalizedSearch)),
            };
          })
          .filter((section) => section.rows.length > 0);
        const matchedDetails = guide.details.filter((detail) =>
          [detail.title, detail.description].some((value) =>
            value.toLowerCase().includes(normalizedSearch)
          )
        );

        return {
          ...guide,
          searchMatchedDetails: headerMatches ? guide.details : matchedDetails,
          searchMatchedSections: headerMatches ? referenceSections : matchedSections,
        };
      })
      .filter((guide) => {
        if (!normalizedSearch) return true;
        return (
          guide.searchMatchedDetails.length > 0 ||
          (guide.searchMatchedSections?.some((section) => section.rows.length > 0) ?? false)
        );
      });
  }, [guidelineGroups, searchQuery]);

  const searchIsActive = searchQuery.trim().length > 0;

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
    setExpandedGuideId(null);
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);

    if (!value.trim()) {
      setSearchQuery("");
    }
  };

  const handleCopyQuery = async (guideId: string, query: string) => {
    if (!navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(query);
      setCopiedQueryId(guideId);
    } catch {
      setCopiedQueryId(null);
    }
  };

  return (
    <section className="space-y-6 p-6">
      <div
        className="text-general-primary-foreground relative flex min-h-36 w-full flex-col justify-start overflow-hidden rounded-xl bg-cover bg-center bg-no-repeat p-6 shadow-sm"
        style={{
          backgroundImage: `url(${bannerBg})`,
          willChange: "transform",
          contain: "paint",
        }}
      >
        <div className="relative z-10 max-w-[845px]">
          <span className="border-general-primary-foreground/40 bg-general-primary-foreground/10 text-general-primary-foreground inline-flex h-5 items-center rounded-lg border px-2 text-xs leading-none font-bold tracking-[0.05px] uppercase shadow-sm">
            Guideline
          </span>
          <h1 className="mt-4 text-2xl leading-8 font-semibold tracking-normal">
            Manage CDC Connector from a Single Dashboard
          </h1>
          <p className="text-general-primary-foreground mt-1 text-base leading-6 font-normal">
            Learn how to create sources and destinations, run connectors, verify results, and
            troubleshoot issues-step by step.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="bg-general-secondary inline-flex w-fit rounded-[10px] p-[3px] shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("guide")}
            className={cn(
              "min-h-[29px] rounded-[10px] px-2 py-1 text-sm leading-5 font-medium transition-colors",
              activeTab === "guide"
                ? "bg-card text-general-foreground shadow-sm"
                : "text-general-foreground hover:bg-card/50"
            )}
          >
            User Guide
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reference")}
            className={cn(
              "min-h-[29px] rounded-[10px] px-2 py-1 text-sm leading-5 font-medium transition-colors",
              activeTab === "reference"
                ? "bg-card text-general-foreground shadow-sm"
                : "text-general-foreground hover:bg-card/50"
            )}
          >
            Option & Field References
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("implementation")}
            className={cn(
              "min-h-[29px] rounded-[10px] px-2 py-1 text-sm leading-5 font-medium transition-colors",
              activeTab === "implementation"
                ? "bg-card text-general-foreground shadow-sm"
                : "text-general-foreground hover:bg-card/50"
            )}
          >
            Implementation Guide Database
          </button>
        </div>

        <form className="relative w-full md:w-80" onSubmit={handleSearchSubmit}>
          <Input
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search references..."
            className="border-general-border bg-general-input placeholder:text-general-muted-foreground h-9 rounded-lg px-3 pr-9 text-sm leading-5 shadow-xs"
          />
          <button
            type="submit"
            aria-label="Search references"
            className="text-general-muted-foreground hover:bg-general-secondary hover:text-general-foreground absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {filteredGuidelines.map((guide) => {
          const Icon = guide.icon;
          const expanded = searchIsActive || expandedGuideId === guide.id;
          const details = searchIsActive ? guide.searchMatchedDetails : guide.details;
          const referenceSections = searchIsActive
            ? guide.searchMatchedSections
            : REFERENCE_SECTIONS_BY_ID[guide.id];
          const implementationQuery = guide.query;
          const matchCount = referenceSections
            ? referenceSections.reduce((total, section) => total + section.rows.length, 0)
            : details.length;

          return (
            <article
              key={guide.id}
              className="border-general-border bg-card hover:border-unofficial-border-3 rounded-xl border p-6 transition-colors"
            >
              <div className="flex min-h-14 flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  {guide.badge ? (
                    <div
                      className={cn(
                        "text-general-primary-foreground flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm leading-5 font-semibold",
                        guide.badge.className
                      )}
                    >
                      {guide.badge.label}
                    </div>
                  ) : (
                    <div className="bg-general-table-striped text-general-destructive flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                      {Icon && <Icon className="h-4 w-4" />}
                    </div>
                  )}

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-general-foreground text-lg leading-7 font-semibold tracking-normal">
                        <HighlightedText text={guide.title} query={searchQuery} />
                      </h2>
                      {guide.showGuidanceCount !== false && (
                        <span className="bg-general-secondary text-general-foreground inline-flex h-5 items-center rounded-lg px-2 text-xs leading-4 font-bold tracking-[0.05px]">
                          {guide.details.length} Guidance
                        </span>
                      )}
                      {searchIsActive && (
                        <span className="bg-general-destructive text-general-destructive-foreground inline-flex h-5 items-center rounded-lg px-2 text-xs leading-4 font-bold tracking-[0.05px]">
                          {matchCount} Match
                        </span>
                      )}
                    </div>
                    <p className="text-general-muted-foreground text-sm leading-5 font-normal tracking-[0.025px]">
                      <HighlightedText text={guide.description} query={searchQuery} />
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={searchIsActive}
                  onClick={() => setExpandedGuideId(expanded ? null : guide.id)}
                  className="bg-general-secondary text-general-foreground hover:bg-unofficial-accent-2 h-10 w-full justify-center gap-2 rounded-lg px-5 text-sm font-medium shadow-none disabled:opacity-100 md:w-36"
                >
                  {expanded ? "Show Less" : "Show Detail"}
                  <ChevronDown
                    className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
                  />
                </Button>
              </div>

              {expanded && (
                <div className="border-general-border mt-6 border-t pt-6">
                  {implementationQuery ? (
                    <QueryPanel
                      query={implementationQuery}
                      searchQuery={searchQuery}
                      copied={copiedQueryId === guide.id}
                      onCopy={() => void handleCopyQuery(guide.id, implementationQuery)}
                    />
                  ) : referenceSections ? (
                    <ReferenceSections sections={referenceSections} query={searchQuery} />
                  ) : (
                    <ul className="flex flex-wrap gap-6">
                      {details.map((detail, index) => (
                        <li
                          key={`${guide.id}-${detail.title}`}
                          className={cn(
                            "bg-card min-h-40 w-full rounded-xl border p-6 md:w-[326px]",
                            guide.highlightFirstDetail && index === 0
                              ? "border-general-primary"
                              : "border-general-border"
                          )}
                        >
                          <span className="bg-general-primary text-general-primary-foreground flex h-6 w-6 items-center justify-center rounded-full text-base leading-none font-semibold">
                            {index + 1}
                          </span>
                          <div className="mt-4 space-y-2">
                            <h3 className="text-general-foreground text-base leading-6 font-semibold tracking-normal">
                              <HighlightedText text={detail.title} query={searchQuery} />
                            </h3>
                            <p className="text-general-muted-foreground text-sm leading-5 font-normal tracking-[0.025px]">
                              <HighlightedText text={detail.description} query={searchQuery} />
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {filteredGuidelines.length === 0 && (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 text-center">
            <div className="bg-general-secondary text-general-foreground flex h-10 w-10 items-center justify-center rounded-lg">
              <SearchX className="h-6 w-6" />
            </div>
            <div className="w-full space-y-1">
              <p className="text-unofficial-data-foreground text-base leading-6 font-medium tracking-normal">
                We couldn't find a match
              </p>
              <p className="text-general-muted-foreground mx-auto max-w-[520px] text-sm leading-5 font-normal tracking-[0.025px] whitespace-pre-wrap">
                Your search didn't return any matches. Take a moment to review your typing{"\n"}
                or try using more general terms to see more results.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
