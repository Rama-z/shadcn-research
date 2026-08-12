import { Button, Input } from "@/components";
import bannerBg from "@/assets/banner-background.webp";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cable,
  CheckCircle2,
  Check,
  ChevronDown,
  Copy,
  Database,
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
  modalCategory?: string;
  icon?: ComponentType<{ className?: string }>;
  badge?: {
    label: string;
    className: string;
  };
  badges?: {
    label: string;
    className: string;
  }[];
  details: GuidelineDetail[];
  query?: string;
  showGuidanceCount?: boolean;
};

type GuidelineDetail = {
  title: string;
  description: string;
  modalTitle?: string;
  modalDescription?: string;
  steps?: string[];
  scenario?: string;
  troubleshoot?: string;
  troubleshootSteps?: string[];
  preventiveMeasure?: string;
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

async function copyTextToClipboard(text: string) {
  let clipboardError: unknown;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch (error) {
    // Continue with the legacy fallback when the browser blocks the modern API.
    clipboardError = error;
  }

  if (typeof document !== "undefined" && document.body) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.setAttribute("readonly", "");
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "-9999px";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);

    try {
      textArea.focus();
      textArea.select();
      textArea.setSelectionRange(0, text.length);

      if (document.execCommand("copy")) return;
    } finally {
      textArea.remove();
    }
  }

  throw clipboardError instanceof Error
    ? clipboardError
    : new Error("Clipboard access is not available in this browser");
}

type UserGuideDetailDialogProps = {
  category: string;
  detail: GuidelineDetail | null;
  detailIndex: number | null;
  detailCount: number;
  previousTitle?: string;
  nextTitle?: string;
  onOpenChange: (open: boolean) => void;
  onNavigate: (index: number) => void;
};

function UserGuideDetailDialog({
  category,
  detail,
  detailIndex,
  detailCount,
  previousTitle,
  nextTitle,
  onOpenChange,
  onNavigate,
}: UserGuideDetailDialogProps) {
  const isOpen = detail !== null && detailIndex !== null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto p-4 sm:max-w-[800px] sm:p-6">
        {detail && detailIndex !== null && (
          <>
            <DialogHeader className="gap-2 pr-8 text-left">
              <span className="bg-general-primary text-general-primary-foreground inline-flex w-fit items-center rounded-md px-2 py-0.5 text-xs leading-4 font-semibold">
                {category}
              </span>
              <DialogTitle className="text-general-foreground text-base leading-6 font-semibold">
                {detail.modalTitle ?? detail.title}
              </DialogTitle>
              <DialogDescription className="text-general-muted-foreground text-sm leading-5">
                {detail.modalDescription ?? detail.description}
              </DialogDescription>
            </DialogHeader>

            {detail.steps && detail.steps.length > 0 && (
              <div className="border-general-border border-t pt-4">
                <h3 className="text-general-foreground text-sm leading-5 font-semibold">
                  Step & Flow:
                </h3>
                <ol className="mt-4 space-y-3">
                  {detail.steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-3">
                      <span className="bg-general-destructive text-general-destructive-foreground flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs leading-4 font-semibold">
                        {index + 1}
                      </span>
                      <span className="text-general-foreground text-sm leading-5">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {detailIndex > 0 && previousTitle ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate(detailIndex - 1)}
                  className="h-9 max-w-[48%] gap-2 rounded-lg px-3 text-xs font-medium shadow-none sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="truncate">Prev: {previousTitle}</span>
                </Button>
              ) : (
                <span />
              )}

              {detailIndex < detailCount - 1 && nextTitle ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate(detailIndex + 1)}
                  className="ml-auto h-9 max-w-[48%] gap-2 rounded-lg px-3 text-xs font-medium shadow-none sm:text-sm"
                >
                  <span className="truncate">Next: {nextTitle}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type TroubleshootingDetailDialogProps = {
  category: string;
  detail: GuidelineDetail | null;
  detailIndex: number | null;
  detailCount: number;
  previousTitle?: string;
  nextTitle?: string;
  onOpenChange: (open: boolean) => void;
  onNavigate: (index: number) => void;
};

function TroubleshootingDetailDialog({
  category,
  detail,
  detailIndex,
  detailCount,
  previousTitle,
  nextTitle,
  onOpenChange,
  onNavigate,
}: TroubleshootingDetailDialogProps) {
  const isOpen = detail !== null && detailIndex !== null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] min-w-0 overflow-x-hidden overflow-y-auto p-4 sm:max-w-[1024px] sm:p-6">
        {detail && detailIndex !== null && (
          <>
            <DialogHeader className="min-w-0 gap-2 pr-8 text-left">
              <span className="bg-general-primary text-general-primary-foreground inline-flex w-fit items-center rounded-md px-2 py-0.5 text-xs leading-4 font-semibold">
                {category}
              </span>
              <DialogTitle className="text-general-foreground min-w-0 text-base leading-6 font-semibold break-words">
                {detail.modalTitle ?? detail.title}
              </DialogTitle>
              <DialogDescription className="text-general-muted-foreground min-w-0 text-sm leading-5 break-words">
                {detail.modalDescription ?? detail.description}
              </DialogDescription>
            </DialogHeader>

            {(detail.scenario ||
              detail.troubleshoot ||
              detail.troubleshootSteps ||
              detail.preventiveMeasure) && (
              <div className="border-general-border min-w-0 space-y-4 border-t pt-4">
                {detail.scenario && (
                  <section className="space-y-1">
                    <h3 className="text-general-foreground text-sm leading-5 font-semibold">
                      Scenario
                    </h3>
                    <p className="text-general-muted-foreground min-w-0 text-sm leading-5 break-words">
                      {detail.scenario}
                    </p>
                  </section>
                )}

                {(detail.troubleshoot || detail.troubleshootSteps) && (
                  <section className="space-y-1">
                    <h3 className="text-general-foreground text-sm leading-5 font-semibold">
                      Troubleshoot
                    </h3>
                    {detail.troubleshootSteps ? (
                      <ol className="text-general-muted-foreground min-w-0 list-decimal space-y-1 pl-5 text-sm leading-5 break-words">
                        {detail.troubleshootSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-general-muted-foreground min-w-0 text-sm leading-5 break-words">
                        {detail.troubleshoot}
                      </p>
                    )}
                  </section>
                )}

                {detail.preventiveMeasure && (
                  <section className="space-y-1">
                    <h3 className="text-general-foreground text-sm leading-5 font-semibold">
                      Preventive Measure
                    </h3>
                    <p className="text-general-muted-foreground min-w-0 text-sm leading-5 break-words">
                      {detail.preventiveMeasure}
                    </p>
                  </section>
                )}
              </div>
            )}

            <div className="flex min-w-0 items-center justify-between gap-3 pt-2">
              {detailIndex > 0 && previousTitle ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate(detailIndex - 1)}
                  className="h-9 max-w-[48%] min-w-0 gap-2 overflow-hidden rounded-lg px-3 text-xs font-medium shadow-none sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="min-w-0 truncate">Prev: {previousTitle}</span>
                </Button>
              ) : (
                <span />
              )}

              {detailIndex < detailCount - 1 && nextTitle ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onNavigate(detailIndex + 1)}
                  className="ml-auto h-9 max-w-[48%] min-w-0 gap-2 overflow-hidden rounded-lg px-3 text-xs font-medium shadow-none sm:text-sm"
                >
                  <span className="min-w-0 truncate">Next: {nextTitle}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const USER_GUIDES: GuidelineGroup[] = [
  {
    id: "login",
    title: "Login",
    description: "Access dashboard and session management",
    icon: LogIn,
    details: [
      {
        title: "Access CDC Dashboard",
        description:
          "Use the CDC Connector menu to view and manage CDC configurations from the dashboard. The page is successfully opened if the connector list appears on the screen.",
        steps: [
          "Log in to the UNEM Dashboard",
          "Select the CDC Connector menu",
          "Wait for the CDC Connector page to load",
        ],
      },
      {
        title: "Session Expired / Logout",
        modalTitle: "Expired / Logout",
        description:
          "A session timeout requires the user to log in again before continuing their work. Unsaved input may be lost when the session ends.",
        steps: [
          "Click Logout to exit the dashboard.",
          "If your session ends, please log in again.",
          "Reopen the CDC Connector menu.",
        ],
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
        steps: [
          "Open the CDC Connector menu",
          "View the list of connectors in the main table",
          "Use the scroll if the columns are not fully visible",
        ],
      },
      {
        title: "Filter Connector",
        description:
          "Filter helps users display only certain connectors. Users can filter by status, source connector name, destination type, destination name, or topic based on available options.",
        steps: [
          "Select the filter you want to use",
          "Enter or select the filter value",
          "Click Apply/Search if the button is available",
          "Click Reset/Clear to remove the filter",
        ],
      },
      {
        title: "Search Connector",
        description:
          "Search is used to quickly find connectors based on keywords. If no results are found, the page shows a message indicating no data was found.",
        steps: [
          "Enter keywords in the search box",
          "Press Enter or click the search icon",
          "Clear keywords to return to the initial list",
        ],
      },
      {
        title: "Sorting and Pagination",
        description:
          "Sorting changes the order of data displayed in the table. Pagination helps users navigate pages when there are many connectors.",
        steps: [
          "Click the sortable column header",
          "Select the next or previous page",
          "Change rows per page if needed",
        ],
      },
      {
        title: "Refresh Connector Status",
        description:
          "Refresh updates the list and status of connectors on the dashboard. Use refresh after actions like Run, Stop, Restart, Edit, or Delete.",
        steps: [
          "Click the Refresh/Reload button",
          "Wait for the loading process to finish",
          "Check the latest status in the Connector Status column",
        ],
      },
      {
        title: "Loading, Empty, Error State",
        description:
          "The dashboard can show several states: loading, empty data, empty filter results, request error, or access denied. Follow the instructions in the displayed message, such as resetting filters, refreshing, logging in again, or contacting the admin.",
        modalDescription: "Step and guidance flow",
        steps: [
          "Open the CDC Connector page",
          "Observe the state while data is loading",
          "Follow the message displayed if data is empty or the request fails",
        ],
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
        steps: ["Click Create New", 'Select "Source"'],
      },
      {
        title: "Connector Identify",
        description:
          "Connector Name serves as the connector's identity on the dashboard. Use a clear and recognizable name. The connector name must be unique.",
        steps: [
          "Database Type Content",
          "Connector Name Content.",
          "Click Next after required fields are valid.",
        ],
      },
      {
        title: "Database Connection",
        description:
          "This section is for entering the source database connection information. Run Test ensures the connection data entered is valid. Users can proceed to the next step after a successful test.",
        steps: [
          "Enter Database Hostname",
          "Enter Database Port",
          "Enter Database Username",
          "Enter Database Password",
          "Enter Database Name",
          "Click Run Test",
        ],
      },
      {
        title: "Source Object Scope",
        description:
          "Object Scope defines which schema and tables the connector will process. Fill in according to the database objects to be used in the CDC configuration.",
        steps: [
          "Fill Schema Include List",
          "Fill Table Include List",
          "Fill Snapshot Include Collection List if needed",
          "Click Next",
        ],
      },
      {
        title: "CDC Snapshot",
        description:
          "Snapshot Mode determines how the connector reads the initial data from the source. Choose the mode that fits your data retrieval needs on the dashboard.",
        steps: [
          "Select Snapshot Mode",
          "Fill in Slot Name if requested",
          "Fill in Publication Name if requested",
          "Fill in Plugin Name if requested",
          "Set Tombstone On Delete if needed",
          "Click Next or Review",
        ],
      },
      {
        title: "Kafka",
        description: "Prefix will be used by Debezium to create the Kafka topic name.",
        steps: [
          "Enter the Topic Prefix for the Kafka topic naming prefix to be created",
          "Check the full Kafka Topic Name to be created in the Topic Name preview",
        ],
      },
      {
        title: "Review Source Configuration",
        description:
          "Review helps users verify the source configuration before creation. Check every detail carefully because incorrect settings can cause the connector to fail.",
        steps: [
          "Open the review page before submitting",
          "Double-check the database type, connector name, connection, object scope, and snapshot",
          "Click Back to edit or Submit to save",
        ],
      },
      {
        title: "Source Validation",
        description:
          "Validation helps users identify fields that are incomplete or incorrectly formatted. Examples include required fields left empty, invalid ports, duplicate connector names, or failed connection tests.",
        steps: [
          "Fill in the source form",
          "Read the validation message on the field",
          "Correct the invalid fields",
        ],
      },
      {
        title: "Optional / Advanced Field",
        description:
          "Optional fields can be used for additional configuration needs. If unsure, use the default value or leave it empty if the dashboard allows.",
        steps: [
          "Open the step that has an optional field",
          "Fill in the optional field if needed",
          "Leave it empty if not used",
          "Click Next/Save",
        ],
      },
      {
        title: "Back / Cancel Create Source",
        description:
          "Back lets you review or change inputs from the previous step. Cancel closes the form. Unsaved data may be lost.",
        steps: [
          "Click Back to return to the previous step",
          "Click Cancel/Close to exit the creation flow",
          "Confirm if a discard changes message appears",
        ],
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
        steps: ["Click Create New", 'Select "Destination"'],
      },
      {
        title: "Create Connector Destination to Database",
        description:
          "This section is for setting up the target database. Fill in all required fields so the dashboard can validate the destination connection.",
        steps: [
          "Select Source Name",
          'Select the "Database" option',
          "Select the destination database type",
          "Enter the destination name or connector destination name",
        ],
      },
      {
        title: "Database Connection",
        description:
          "This section is for entering the destination database connection details. Run Test verifies the connection data is valid. You can proceed to the next step once the test passes.",
        steps: [
          "Enter Database Hostname",
          "Enter Database Port",
          "Enter Database Username",
          "Enter Database Password",
          "Enter Database Name",
          "Click Run Test",
        ],
      },
      {
        title: "Target Table & Write Behaviour",
        description:
          "This section contains fields to specify where and how CDC data is written to the target database.",
        steps: [
          "Fill in the required fields to create a connector",
          "Use the tooltip guide feature for information about each field",
        ],
      },
      {
        title: "Source/Kafka Inherited",
        description:
          "Mapping defines the link between the selected topic and the target table. Ensure the topic, table, and schema match your needs so data routes correctly.",
        steps: [
          "Check the source connector name and source table",
          "Select the source topic from Kafka for the data to be input into the destination database.",
        ],
      },
      {
        title: "Create Connector Destination to Kafka",
        description:
          "Add Kafka connector destination to create a Kafka destination configuration from the dashboard.",
        steps: [
          "Select Source Name",
          'Select the "Kafka" option',
          "Select the Kafka topic to send",
        ],
      },
      {
        title: "Target Kafka Destination",
        description:
          "This section is for entering Kafka destination connection details. Run Test confirms the connection data is valid. You can continue after a successful test.",
        steps: [
          "Fill in Destination and connector name",
          "Enter Kafka Connect Host Destination",
          "Enter Kafka Connect Port Destination",
          "Enter Target Cluster Alias",
          "Enter Target Cluster Bootstrap Kafka Destination",
          "Click Run Test if needed",
        ],
      },
      {
        title: "Output Format & Transform",
        description:
          'Use this section to select the data output format. "Normal" keeps the JSON intact and creates a MirrorSourceConnector. "Flat JSON" calls an external API service to convert simplified JSON for the target Kafka cluster.',
        steps: [
          "Select the output format of the Kafka topic being sent",
          "Check and adjust other fields if necessary",
        ],
      },
      {
        title: "Kafka Destination Security",
        description:
          "Use this step to configure authentication and encryption for the target Kafka cluster.",
        steps: [
          "Choose the security authentication type for the Kafka target: SSL, SASL, or SASL with SSL",
          "Enter the configuration for each required security authentication type",
        ],
      },
      {
        title: "Destination Validation",
        description:
          "Destination validation helps ensure your connection and mapping are correct. Examples: required fields missing, invalid port, destination name already used, invalid topic/table, or connection test failed.",
        steps: [
          "Fill in the destination form",
          "Read the validation message in the field",
          "Correct the invalid input",
          "Repeat Run Test if needed",
        ],
      },
      {
        title: "Back / Cancel Destination Flow",
        description:
          "Back lets you review or change destination inputs from the previous step. Cancel closes the form. Unsaved changes won't be applied.",
        steps: [
          "Click Back to return to the previous step",
          "Click Cancel/Close to exit the destination form",
          "Confirm if a discard changes message appears",
        ],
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
        steps: [
          "Complete the source and destination form",
          "Open the review page if available",
          "Click Apply Configuration/Create/Submit",
          "Wait for the process to finish",
        ],
      },
      {
        title: "Run Connector",
        description:
          "Run is used to start a connector that is currently stopped. The Run action is usually only available when the connector status is Stop or Stopped.",
        steps: [
          "Find the connector in the table",
          "Click the Run action",
          "Wait for the status to change",
        ],
      },
      {
        title: "Stop Connector",
        description:
          "Stop is used to halt a running connector. Make sure the selected connector is correct before stopping it.",
        steps: [
          "Find connectors with Running status",
          "Click the Stop action",
          "Confirm if a confirmation message appears",
          "Wait for the status to change.",
        ],
      },
      {
        title: "Restart Connector",
        description:
          "Restart lets you restart a connector from the dashboard. During the restart, the connector's status may temporarily change until the process completes.",
        steps: [
          "Find the connector on the table",
          "Click the Restart action",
          "Confirm if a confirmation message appears",
          "Wait for the latest status",
        ],
      },
      {
        title: "Edit Connector",
        description:
          "Edit Connector allows you to update an existing connector's configuration. Some changes may require a restart to apply the new settings.",
        steps: [
          "Click the Edit action",
          "Change the necessary configuration",
          "Click Save",
          "Restart if prompted",
        ],
      },
      {
        title: "Delete Connector",
        description:
          "Delete Connector removes a connector from the dashboard list. Confirm the connector name in the confirmation message matches the one you want to delete.",
        steps: [
          "Click the Delete action",
          "Read the confirmation message",
          "Click Confirm to delete or Cancel to abort",
        ],
      },
      {
        title: "Status Definition",
        description:
          "Status shows the current condition of the connector. Examples include Running, Stopped, Error, Creating, Updating, Restarting, Deleting, or Unknown.",
        steps: [
          "Read the status in the Connector Status column",
          "Use the action according to the displayed status",
        ],
      },
      {
        title: "Action Availability",
        description:
          "Available actions depend on the connector's status and your account permissions. If an action is disabled, the connector might be in a state that doesn't support it.",
        steps: [
          "Open the table connector",
          "Check whether the action is active or inactive",
          "Read the tooltip or message that appears if the action cannot be used",
        ],
      },
      {
        title: "Confirmation Modal",
        description:
          "The confirmation modal helps prevent accidental actions. Always verify the connector name before performing important actions like Stop, Restart, or Delete.",
        steps: [
          "Click the action that shows confirmation",
          "Read the connector name and action impact",
          "Click Confirm to proceed or Cancel to abort",
        ],
      },
      {
        title: "Toast / Notification",
        description:
          "Notifications inform you if an action succeeded, failed, or needs your attention. Use these messages as guidance for your next steps.",
        steps: [
          "Run action on the dashboard",
          "Read the toast/notification that appears",
          "Close the notification if needed",
        ],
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
        steps: [
          "Submit connector configuration",
          "Return to connector table",
          "Search for the newly created connector",
          "Open details if needed",
        ],
      },
      {
        title: "After Update Success",
        description:
          "After saving changes successfully, the dashboard shows the latest configuration. If a success message appears, the user can proceed to the next action as needed.",
        steps: [
          "Save changes to the connector, source, or destination",
          "Return to the table or details",
          "Ensure the modified data is displayed correctly",
        ],
      },
      {
        title: "After Operation Action",
        description:
          "Verify the action by checking status changes or data updates in the dashboard table. If the action fails, read the displayed error message.",
        steps: [
          "Click Run, Stop, Restart, or Delete",
          "Wait for the process to finish",
          "Check the status or table changes",
        ],
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    description: "Handle common errors and issues",
    modalCategory: "Troubleshoot",
    icon: AlertTriangle,
    details: [
      {
        title: "Form Validation Error",
        description:
          "Validation error muncul ketika input belum lengkap atau belum sesuai format. Perbaiki field yang ditandai sebelum melanjutkan ke step berikutnya.",
        steps: [
          "Check fields with error messages",
          "Read the validation message",
          "Fix the field",
          "Click Run Test, Next, or resubmit",
        ],
      },
      {
        title: "Create or Update Failed",
        description:
          "Create or update can fail if there are invalid inputs or if the saving process is unsuccessful. Use the error messages on the dashboard to identify what needs fixing.",
        steps: [
          "Read the error message displayed",
          "Check the fields you just filled or changed",
          "Fix the configuration via the dashboard",
          "Resubmit",
        ],
      },
      {
        title: "Action Failed",
        description:
          "Action failed means the dashboard couldn't complete the selected action. Check the error message and latest status before retrying.",
        steps: [
          "Click the Run, Stop, Restart, or Delete action",
          "If it fails, read the error message",
          "Click Refresh to see the latest status",
          "Try the action again if still needed",
        ],
      },
      {
        title: "No Data / Empty Result",
        description:
          "Sorting changes the order of data shown in the table. Pagination helps users browse pages when many connectors exist.",
        steps: [
          "Check the filter and search keywords",
          "Click Reset/Clear filter",
          "Click Refresh if needed",
        ],
      },
      {
        title: "Error Detail from Dashboard",
        description:
          "Error details help users understand why a connector has issues based on dashboard info. Use these details when asking admin or support for help.",
        steps: [
          "Open the connector with Error/Failed status",
          "Click Details or View Error if available",
          "Read the displayed error message",
          "Save a screenshot if escalation is required",
        ],
      },
      {
        title: "Permission Issue",
        description:
          "Access rights determine which menus and actions a user can use. If needed features are missing, ask admin to check access rights.",
        steps: [
          "Open the CDC Connector menu",
          "Look for access denied messages or inactive actions",
          "Contact the admin if additional access is needed",
        ],
      },
    ],
  },
];

type UserGuideDetailEntry = {
  guideId: string;
  guideTitle: string;
  guideCategory: string;
  detail: GuidelineDetail;
  detailIndex: number;
};

const USER_GUIDE_DETAILS: UserGuideDetailEntry[] = USER_GUIDES.flatMap((guide) =>
  guide.details.map((detail, detailIndex) => ({
    guideId: guide.id,
    guideTitle: guide.title,
    guideCategory: guide.modalCategory ?? guide.title,
    detail,
    detailIndex,
  }))
);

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

const TROUBLESHOOTING_DATABASE_GUIDES: GuidelineGroup[] = [
  {
    id: "troubleshooting-database-postgresql-citus",
    title: "PostgreSQL / Citus",
    description: "Common PostgreSQL and Citus database errors during CDC setup and operation.",
    badges: [
      { label: "PG", className: "bg-[#172554]" },
      { label: "CT", className: "bg-[#0f9d95]" },
    ],
    details: [
      {
        title: "Replication Slot Quota Limit",
        description:
          '"all replication slots are in use" / "maximum number of replication slots exceeded"',
        scenario:
          "A new source connector tries to create a logical replication slot, but max_replication_slots has been reached.",
        troubleshootSteps: [
          "Check current slots in pg_replication_slots.",
          "Confirm which slots are still used by active connectors.",
          "Drop only obsolete slots.",
          "If capacity is genuinely insufficient, increase max_replication_slots and restart PostgreSQL if required by the environment.",
        ],
        preventiveMeasure:
          "Monitor slot usage and define one unique slot per active connector. Remove abandoned slots only after confirming they are no longer referenced.",
      },
      {
        title: "Logical Replication Not Enabled",
        description:
          'Typical detail: logical decoding is unavailable because wal_level is not "logical".',
        scenario:
          "Connector validation/startup is attempted on a PostgreSQL instance that is not prepared for logical decoding.",
        troubleshoot:
          "Run SHOW wal_level; verify logical replication prerequisites such as wal_level=logical and sufficient wal_sender/slot capacity. Apply server configuration through the DBA and restart/reload as required.",
        preventiveMeasure:
          "Add a source pre-check for wal_level, max_wal_senders, and max_replication_slots before connector creation.",
      },
      {
        title: "Replication Slot Already Active",
        description:
          'Typical detail: replication slot "<slot>" is active / already in use by another PID.',
        scenario:
          "Two running connectors use the same slot name, or an old connector/session still owns the configured slot.",
        troubleshoot:
          "Check pg_replication_slots.active and active_pid. Stop the connector that legitimately owns the slot or assign a different unique slot to the new connector. Do not force-drop an active slot.",
        preventiveMeasure:
          "Generate/validate unique slot names per source connector and block duplicate active slot assignment in the dashboard.",
      },
      {
        title: "Publication Missing or Table Not Published",
        description:
          "Connector may be RUNNING but changes from the expected table do not appear; publication does not include the table.",
        scenario:
          "pgoutput is used, but publication configuration or table filters do not include the selected source table.",
        troubleshoot:
          "Inspect pg_publication and pg_publication_tables. Verify publication.name / autocreate mode and table.include.list. Add the intended table to the publication or correct the connector filters.",
        preventiveMeasure:
          "Validate that every selected table is present in the effective publication before activation.",
      },
      {
        title: "Replication / Table Permission Denied",
        description:
          '"permission denied" when creating/using a publication, replication slot, or reading the source table.',
        scenario:
          "The Debezium user can connect but does not have the permissions required for replication, snapshot SELECT, or publication management.",
        troubleshoot:
          "Grant the minimum required LOGIN/REPLICATION permissions and SELECT on captured tables. If Debezium must create/manage publications, grant the required database/table ownership or CREATE privileges according to the chosen publication mode.",
        preventiveMeasure:
          "Use a dedicated CDC role and run a privilege pre-flight check instead of using superuser credentials.",
      },
      {
        title: "Inactive Slot Retains WAL / Disk Growth",
        description:
          "PostgreSQL disk/WAL usage keeps increasing while a connector is stopped or unable to consume.",
        scenario:
          "A logical replication slot retains WAL required by the connector; a long-inactive slot can prevent WAL cleanup.",
        troubleshoot:
          "Check pg_replication_slots and retained WAL size. Restore the connector if it is still needed. If the connector is permanently retired, remove its slot only after confirming offsets/recovery requirements.",
        preventiveMeasure:
          "Monitor inactive slots, WAL retention, and free disk space; define a controlled connector decommission procedure.",
      },
    ],
  },
  {
    id: "troubleshooting-database-mysql-mariadb",
    title: "MySQL / MariaDB",
    description: "Common MySQL and MariaDB database errors during CDC setup and operation.",
    badges: [
      { label: "MY", className: "bg-[#2563eb]" },
      { label: "MA", className: "bg-[#a855f7]" },
    ],
    details: [
      {
        title: "Binary Logging Disabled",
        description:
          "Connector cannot stream because binary logging is disabled or no usable binlog is available.",
        scenario: "The source database is not configured to produce binary logs required for CDC.",
        troubleshoot:
          "Verify log_bin / binary logging is enabled. For managed services, also check service-specific requirements such as backup settings. Restart or apply DB configuration as required by the platform.",
        preventiveMeasure:
          "Include a binlog-enabled check in database onboarding before users can create a source connector.",
      },
      {
        title: "Invalid Binlog Format / Row Image",
        description:
          "Typical validation issue: binlog_format is not ROW or binlog_row_image is not FULL.",
        scenario:
          "The database is producing binlog events in a format that does not contain the row-level information expected by Debezium.",
        troubleshoot:
          "Check SHOW VARIABLES for binlog_format and binlog_row_image. Configure ROW and FULL respectively, following DBA/change-control procedures.",
        preventiveMeasure:
          "Validate required binlog settings during connection testing, not only after the connector is deployed.",
      },
      {
        title: "Binlog Position No Longer Available",
        description:
          "Connector reports that the binlog file/position recorded in its offset is no longer available or has been purged.",
        scenario:
          "Connector downtime exceeded binlog retention, or binlogs were manually purged before the connector resumed.",
        troubleshoot:
          "Confirm the required binlog is gone. If recovery from the old offset is impossible, decide whether to perform a new snapshot/rebaseline according to data consistency requirements. Increase retention where appropriate.",
        preventiveMeasure:
          "Set binlog retention longer than the maximum expected connector outage and monitor connector lag.",
      },
    ],
  },
  {
    id: "troubleshooting-database-sql-server",
    title: "SQL Server",
    description: "Common SQL Server database errors during CDC setup and operation.",
    badges: [{ label: "SS", className: "bg-[#ef4444]" }],
    details: [
      {
        title: "CDC Not Enabled on Database or Table",
        description:
          "No CDC capture instance is found / expected table does not appear in SQL Server CDC metadata.",
        scenario:
          "The database or selected source table has not been enabled for SQL Server Change Data Capture.",
        troubleshoot:
          "Verify CDC at database level and for each captured table. Use SQL Server CDC metadata/stored procedures to confirm the capture instance. Enable CDC through a DBA account where missing.",
        preventiveMeasure:
          "Make CDC enablement a prerequisite check for every selected SQL Server table.",
      },
      {
        title: "CDC Capture Job / SQL Server Agent Not Running",
        description:
          "Connector starts but new changes are not populated into CDC change tables, resulting in no new events.",
        scenario:
          "SQL Server CDC capture depends on the SQL Server Agent/capture process in applicable deployments.",
        troubleshoot:
          "Verify SQL Server Agent and the CDC capture job status. Start/fix the job, then confirm that CDC change tables receive new rows before troubleshooting Kafka Connect further.",
        preventiveMeasure:
          "Monitor SQL Server Agent and CDC capture-job health as part of CDC platform monitoring.",
      },
      {
        title: "CDC Table Access Permission Denied",
        description: '"permission denied" / connector cannot read CDC metadata or change tables.',
        scenario:
          "The connector user can connect to SQL Server but cannot access the CDC capture instance or source table metadata.",
        troubleshoot:
          "Verify the user can query the required CDC tables/metadata and has SELECT access to captured tables for snapshotting. Grant only the required database permissions.",
        preventiveMeasure:
          "Use a dedicated CDC login/role and validate access to every configured database/table before deployment.",
      },
    ],
  },
  {
    id: "troubleshooting-database-oracle",
    title: "Oracle",
    description: "Common Oracle database errors during CDC setup and operation.",
    badges: [{ label: "OR", className: "bg-[#ec4899]" }],
    details: [
      {
        title: "Supplemental Logging Not Enabled",
        description:
          "Connector warning/error indicates insufficient supplemental logging for captured tables.",
        scenario:
          "Oracle redo logs do not contain enough column information to reconstruct accurate before/after row state.",
        troubleshoot:
          "Verify minimal database-level supplemental logging and the required table-level supplemental logging for captured tables. Apply changes selectively with the DBA because supplemental logging increases redo volume.",
        preventiveMeasure:
          "Size redo/archive retention for expected outages and monitor archive destination health and LogMiner lag.",
      },
      {
        title: "Required Redo / Archive Log or SCN Not Available",
        description:
          "Typical detail includes missing archive log, inconsistent redo thread, or SCN/redo position no longer available.",
        scenario:
          "The connector resume position references redo/archive information that is no longer accessible, often after retention gaps or archive failures.",
        troubleshoot:
          "Check archive destination health, available redo/archive sequences, and the connector resume SCN. Restore the missing log if possible; otherwise assess a controlled re-snapshot/rebaseline. Investigate archive destination capacity/latency.",
        preventiveMeasure:
          "Size redo/archive retention for expected outages and monitor archive destination health and LogMiner lag.",
      },
      {
        title: "LogMiner / Dictionary Permission Missing",
        description:
          '"ORA-01031: insufficient privileges" or connector cannot access required LogMiner/dynamic performance views.',
        scenario:
          "The Oracle CDC user lacks one or more privileges required by the configured Debezium adapter.",
        troubleshoot:
          "Compare the connector user privileges with the Debezium Oracle setup requirements for the selected adapter. Grant only the required privileges and reconnect.",
        preventiveMeasure:
          "Provision Oracle CDC users from a reviewed role/script and validate privileges before UAT.",
      },
    ],
  },
  {
    id: "troubleshooting-database-all",
    title: "All DB Types",
    description: "Database errors that can affect any supported source or destination database.",
    details: [
      {
        title: "Database Host / Port Unreachable",
        description:
          '"Connection refused", "connect timed out", "Unknown host", or equivalent JDBC/network error.',
        scenario:
          "Kafka Connect runtime cannot reach the database host/port because of wrong values, firewall/security group, routing, DNS, or the DB listener being down.",
        troubleshoot:
          "Test connectivity from the Kafka Connect runtime host/container, not from the user's laptop. Verify host, port, DNS, firewall rules, network route, and DB listener/service status.",
        preventiveMeasure:
          "Run a backend connectivity test from the actual connector runtime before saving a DB connection.",
      },
      {
        title: "Database Authentication Failed",
        description:
          '"password authentication failed", "Access denied", "Login failed", "ORA-01017", or equivalent.',
        scenario:
          "Username/password is incorrect, account is locked/expired, authentication method is unsupported, or the connection points to the wrong DB/service.",
        troubleshoot:
          "Re-validate username, password/secret, database/service name, account state, and authentication method. Rotate the secret if needed. Do not log plaintext credentials.",
        preventiveMeasure:
          "Use secret management, mask passwords in UI/logs, and validate credentials during Test Connection.",
      },
    ],
  },
  {
    id: "troubleshooting-database-destination",
    title: "Destination DB",
    description: "Errors that occur while writing CDC data to a database destination.",
    details: [
      {
        title: "Schema / Data Type Incompatibility",
        description:
          'Examples: "Data schema validation failed", JDBC conversion error, numeric overflow, invalid timestamp, or incompatible column type.',
        scenario:
          "A Kafka record field cannot be represented by the current destination column definition, or source schema changed in a way the sink cannot automatically evolve.",
        troubleshoot:
          "Identify the exact field from the task trace and compare Kafka Connect schema/value with destination DDL. Fix the target type or approved mapping. For new columns, decide whether schema evolution should add them; type changes/removals generally require manual DDL/change management.",
        preventiveMeasure:
          "Define supported source-to-target type mappings and test edge values (NULL, precision/scale, timestamps, large integers) during UAT.",
      },
      {
        title: "DDL Permission Missing for Schema Evolution",
        description:
          '"permission denied" / "not authorized" on CREATE TABLE or ALTER TABLE while schema evolution/auto-create is enabled.',
        scenario:
          "The sink is allowed to create/evolve tables, but the destination DB user has only DML permissions.",
        troubleshoot:
          "Either grant the specifically required CREATE/ALTER privileges to the sink user or disable automatic DDL and have the DBA pre-create/evolve the target schema.",
        preventiveMeasure:
          "Choose one governance model per environment: controlled auto-evolution with DDL rights, or schema evolution = none with DBA-managed DDL.",
      },
      {
        title: "Constraint Violation on Sink Write",
        description:
          "Examples: duplicate key / unique constraint violation, NOT NULL violation, value too long, check constraint failure.",
        scenario:
          "Incoming CDC data or sink write mode conflicts with constraints defined on the target table.",
        troubleshoot:
          "Inspect the failed record and target constraint. For duplicate/replay scenarios, use the intended PK and upsert semantics. For NULL/length/check errors, align target schema or data mapping without weakening valid business constraints blindly.",
        preventiveMeasure:
          "Pre-create/review target constraints, use stable primary keys for CDC, and test replay/update/delete scenarios before production.",
      },
    ],
  },
];

type TroubleshootingDetailEntry = {
  guideId: string;
  guideTitle: string;
  detail: GuidelineDetail;
  detailIndex: number;
};

type TroubleshootingDetailSource = "database" | "connector";

const TROUBLESHOOTING_DATABASE_DETAILS: TroubleshootingDetailEntry[] =
  TROUBLESHOOTING_DATABASE_GUIDES.flatMap((guide) =>
    guide.details.map((detail, detailIndex) => ({
      guideId: guide.id,
      guideTitle: guide.title,
      detail,
      detailIndex,
    }))
  );

const TROUBLESHOOTING_CONNECTOR_GUIDES: GuidelineGroup[] = [
  {
    id: "troubleshooting-connector-all",
    title: "All Connector",
    description: "Common connector errors across source and destination flows.",
    icon: Network,
    details: [
      {
        title: "Duplicate Connector Name",
        description:
          "Kafka Connect returns a conflict / connector with the same name already exists.",
        scenario:
          "User creates a new connector using a name that is already registered in the same Kafka Connect cluster.",
        troubleshoot:
          "Check the connector list. Reuse/update the existing connector only if it is the same logical pipeline; otherwise choose a unique connector name.",
        preventiveMeasure:
          "Validate connector-name uniqueness in the dashboard before POSTing to Kafka Connect.",
      },
      {
        title: "Connector Plugin / Class Not Found",
        description:
          'Typical detail: "Failed to find any class that implements Connector" / connector.class cannot be loaded.',
        scenario:
          "The required Debezium/JDBC/MirrorMaker connector plugin or JDBC driver is missing from the Kafka Connect worker plugin path.",
        troubleshoot:
          "Check installed connector plugins on the worker, plugin.path, connector.class, and required JDBC driver JARs. Install the supported plugin/driver version on every worker, then restart the worker if required.",
        preventiveMeasure:
          "Maintain a versioned worker image with all approved plugins/drivers and verify plugin availability during deployment.",
      },
      {
        title: "Kafka Connect REST API Unreachable",
        description:
          '"Connection refused", timeout, HTTP 5xx, or dashboard cannot call the Connect REST endpoint.',
        scenario:
          "Kafka Connect worker is down/unhealthy, REST host/port is wrong, networking blocks access, or the dashboard points to the wrong Connect cluster.",
        troubleshoot:
          "Check worker process/container health and REST listener. Test the REST endpoint from the dashboard/backend runtime. Verify Connect host/port and network policy.",
        preventiveMeasure:
          "Health-check the Kafka Connect REST API and block connector operations when the worker cluster is unavailable.",
      },
      {
        title: "Task State FAILED",
        description:
          "Connector may show RUNNING while one or more tasks show FAILED with a stack trace.",
        scenario:
          "A runtime error occurred after connector creation: DB/Kafka interruption, bad record, schema change, permission issue, or connector-specific exception.",
        troubleshoot:
          "Always read GET /connectors/<name>/status and the failed task trace first. Fix the root cause, then restart the failed task/connector. Repeated restarts without fixing the trace can hide the real issue.",
        preventiveMeasure:
          "Alert on task-level FAILED state, not only connector-level state; retain task traces for troubleshooting history.",
      },
      {
        title: "Connector RUNNING but No Progress",
        description:
          "Status is RUNNING but source offsets do not advance, destination receives nothing, or consumer lag keeps growing.",
        scenario:
          "Pipeline may be idle, subscribed to the wrong topic/table, blocked by DB locks/slow writes, paused, or unable to discover new records without fully failing.",
        troubleshoot:
          "Check whether new source changes actually exist, topic offsets/lag, task logs, DB locks/latency, and destination throughput. Compare last processed source timestamp/offset with current time.",
        preventiveMeasure:
          "Track last-event time, source/sink offsets, and consumer lag; define an alert threshold for 'running but stale' connectors.",
      },
      {
        title: "Bad Records Silently Skipped",
        description:
          "Connector remains RUNNING but some records never reach the destination; logs/DLQ may be empty.",
        scenario:
          "errors.tolerance=all allows eligible processing errors to be skipped, but error logging or DLQ is not configured/monitored.",
        troubleshoot:
          "Temporarily inspect connector error settings and task logs. Configure error logging and, for sink flows where supported, a DLQ with context. Reprocess/fix skipped records according to data criticality.",
        preventiveMeasure:
          "Keep errors.tolerance=none as the safe default. If all is approved, require DLQ/logging, ownership, alerts, and a replay procedure.",
      },
    ],
  },
  {
    id: "troubleshooting-connector-source",
    title: "Source",
    description: "Errors related to source connector configuration and CDC capture.",
    icon: Sun,
    details: [
      {
        title: "Invalid / Missing Required Connector Configuration",
        description:
          "Connector config validation returns one or more invalid or missing properties.",
        scenario:
          "Required source fields such as hostname, port, user, database, topic prefix, or DB-specific CDC settings are missing/invalid.",
        troubleshoot:
          "Use the connector config validation endpoint/logs to identify the exact property. Correct only the invalid fields and revalidate before creating the connector.",
        preventiveMeasure:
          "Perform server-side schema validation per DB type before submit; do not rely only on frontend required-field checks.",
      },
      {
        title: "Include List Does Not Match the Intended Table",
        description: "Connector is RUNNING but the expected source table produces no topic/events.",
        scenario:
          "schema.include.list / table.include.list is misspelled, incorrectly qualified, case-mismatched, or filters out the intended table.",
        troubleshoot:
          "Confirm the exact database.schema.table naming expected by the selected connector. Compare the configured include lists with source metadata and connector logs.",
        preventiveMeasure:
          "Populate include-list options from discovered source metadata where possible instead of free text.",
      },
      {
        title: "Snapshot Mode Does Not Match Data Expectation",
        description:
          "Existing rows are missing, or connector stops after snapshot when realtime CDC was expected.",
        scenario:
          "snapshot.mode was configured as no_data/never or initial_only when the use case expected initial + streaming behavior.",
        troubleshoot:
          "Check snapshot.mode and connector status. Use initial when an existing-data baseline plus realtime changes is required; use initial_only only for one-time snapshot; use no_data when baseline is already handled separately.",
        preventiveMeasure:
          "Show a clear UI explanation of snapshot behavior and confirm the baseline strategy before connector creation.",
      },
      {
        title: "Topic Prefix / Logical Server Name Collision",
        description:
          "Events from different source connectors resolve to overlapping Kafka topic names or consumers see mixed/unexpected lineage.",
        scenario:
          "Two sources use the same topic prefix/logical server namespace while publishing tables with overlapping names.",
        troubleshoot:
          "Inspect produced topic names and source metadata. Assign a unique topic prefix/logical namespace to each independent source connector and move consumers to the correct topics.",
        preventiveMeasure:
          "Enforce a naming convention and uniqueness check for source topic prefixes.",
      },
      {
        title: "Schema History Topic Access Failure",
        description:
          "Source task fails when reading/writing the Debezium schema history topic; authorization or topic access error is present in the task trace.",
        scenario:
          "Connector cannot create/read/write its schema history topic due to Kafka ACLs, topic settings, or incorrect bootstrap/security configuration.",
        troubleshoot:
          "Verify the schema history topic configuration and Kafka connectivity/ACLs used by the source connector. Restore access before restarting the task.",
        preventiveMeasure:
          "Pre-create/provision required internal topics and ACLs as part of platform setup; monitor them like other critical Kafka topics.",
      },
      {
        title: "Source Log Offset Is No Longer Recoverable",
        description:
          "Task fails after restart because the saved WAL/binlog/LSN/SCN position is older than what the source database still retains.",
        scenario:
          "Connector was offline longer than source log retention or source logs were manually cleaned.",
        troubleshoot:
          "Confirm the database log gap. If the old offset cannot be recovered, perform a controlled rebaseline/new snapshot according to the DB connector's recovery procedure and validate target consistency.",
        preventiveMeasure:
          "Monitor source log and set database log retention to exceed the maximum tolerated connector outage.",
      },
    ],
  },
  {
    id: "troubleshooting-connector-destination-db",
    title: "Destination DB",
    description: "Errors related to writing CDC events into a database destination.",
    icon: Database,
    details: [
      {
        title: "Wrong or Empty Source Topic",
        description:
          "Sink connector is RUNNING but target table receives no rows; selected topic has no matching CDC records.",
        scenario:
          "Destination was created from the wrong source topic, a typo, or a topic that belongs to a different source table.",
        troubleshoot:
          "Verify the selected Source Connector and actual produced topic name in Kafka. Confirm the topic has recent records, then update/recreate the sink subscription if it is wrong.",
        preventiveMeasure:
          "Derive destination topic choices from the selected Source Connector metadata rather than manual free-text entry.",
      },
      {
        title: "Primary Key Configuration Mismatch",
        description:
          "Upsert/delete fails, rows duplicate, or connector reports missing PK field / cannot extract key.",
        scenario:
          "pk.mode does not match where the business key is stored, pk.fields is wrong, or a composite key is incomplete.",
        troubleshoot:
          "Inspect an actual Kafka record key/value. For normal Debezium CDC, use the source key fields as intended by the sink design (commonly record_key). Ensure every configured pk.fields entry exists and composite keys include all required columns.",
        preventiveMeasure:
          "Use upsert for current-state CDC replication when the target DB/dialect and PK design support it. Keep insert only for true append-only event/history tables.",
      },
      {
        title: "Insert Mode Causes Duplicate-Key / Replay Failure",
        description:
          "Duplicate key / unique constraint violation appears during updates, retries, or replay.",
        scenario:
          "insert.mode=insert is used for a CDC replica where the same business key can appear multiple times.",
        troubleshoot:
          "Use upsert for current-state CDC replication when the target DB/dialect and PK design support it. Keep insert only for true append-only event/history tables.",
        preventiveMeasure:
          "Default CDC replica flows to an idempotent/upsert pattern and test task restart/replay behavior in UAT.",
      },
      {
        title: "Delete Event Not Applied",
        description:
          "Rows deleted in the source remain in the target, or sink fails on tombstone/null records.",
        scenario:
          "delete.enabled is false, pk.mode is incompatible, source tombstones are disabled/removed unexpectedly, or transforms/converters change delete semantics.",
        troubleshoot:
          "Verify the user can query the required CDC tables/metadata and has SELECT access to captured tables for snapshotting. Grant only the required database permissions.",
        preventiveMeasure:
          "Test INSERT → UPDATE → DELETE end-to-end for every destination type; document whether the target is current-state or historical.",
      },
      {
        title: "Missing Destination Column with Schema Evolution None",
        description:
          "Task fails with a missing-column / unknown-column error after a new source column appears.",
        scenario:
          "Source schema changed while schema evolution/auto-evolve is disabled and the target table was not altered first.",
        troubleshoot:
          "Add the required destination column through the approved DBA migration, then restart/resume the task. Do not expect schema evolution = none to modify the target.",
        preventiveMeasure:
          "When schema evolution is none, integrate source DDL changes with a pre-deployment target-schema change process.",
      },
      {
        title: "Schema Evolution Basic Cannot Apply DDL",
        description:
          "Task fails while attempting ALTER/CREATE, or the source change is not supported by limited auto-evolution.",
        scenario:
          "Schema evolution is enabled but DB permissions are insufficient, or the change is a type change/drop/PK change that automatic evolution does not perform.",
        troubleshoot:
          "Read the exact DDL error. Grant only required DDL rights if policy allows. For unsupported schema changes, apply manual target DDL and restart after validation.",
        preventiveMeasure:
          "Treat basic evolution as limited column-add support, not full schema migration; test DDL permissions in UAT.",
      },
      {
        title: "Target Table / Identifier Mapping Mismatch",
        description:
          'Examples: "table not found", "column not found", SQL syntax error caused by case, schema, quoting, or topic-to-table mapping.',
        scenario:
          "Target table name, schema, table.name.format, quote identifiers, or case normalization differs from the actual database object.",
        troubleshoot:
          "Compare generated target name/SQL with the real database identifiers. Correct table mapping, schema qualification, and quoting/case settings. For topic names containing dots, verify how the sink parses them.",
        preventiveMeasure:
          "Use metadata-driven destination table selection and test reserved words/mixed-case names before production.",
      },
      {
        title: "Record Schema / Converter Incompatibility",
        description:
          'Examples: "Data schema validation failed", DataException, unsupported record value type, or converter/deserialization error.',
        scenario:
          "The sink receives a record shape/schema different from what it expects, such as Debezium envelope vs transformed payload, incompatible key/value converters, or malformed data.",
        troubleshoot:
          "Inspect the failing topic/partition/offset and raw record structure. Verify key/value converter settings and SMT/external transformation design. Align the sink with either normal Debezium records or the explicitly supported transformed format.",
        preventiveMeasure:
          "Standardize converter/record contracts per flow and keep sample source records for regression tests.",
      },
      {
        title: "Duplicate Records After Restart / Retry",
        description:
          "The same business event appears more than once after a failure/recovery window.",
        scenario:
          "Kafka Connect/JDBC Sink can reprocess records under at-least-once delivery semantics if offsets lag behind already-committed DB writes.",
        troubleshoot:
          "Identify duplicates by business key and offsets. For current-state replication, use a correct PK and upsert/idempotent write mode. For append-only history, include an event/offset identity and design deduplication intentionally.",
        preventiveMeasure:
          "Design destinations for replay: stable keys + upsert for replicas, or explicit deduplication keys for append-only tables.",
      },
      {
        title: "Sink Backlog / Write Timeout",
        description:
          "Consumer lag grows, JDBC timeouts/retries occur, or task repeatedly fails during large batches.",
        scenario:
          "Destination DB is slow/locked, connection pool is constrained, batch size is too aggressive, or tasks.max exceeds target capacity.",
        troubleshoot:
          "Check DB CPU/IO/locks, connector batch/retry logs, and connection count. Reduce batch size/tasks if the DB is saturated, or improve DB capacity/indexing. Scale only after load testing.",
        preventiveMeasure:
          "Start tasks.max at 1, monitor DB load/lag, and change parallelism/batch settings only from measured load tests.",
      },
    ],
  },
  {
    id: "troubleshooting-connector-destination-kafka",
    title: "Destination Kafka",
    description: "Errors related to Kafka brokers, security, topics, and transformations.",
    icon: Target,
    details: [
      {
        title: "Bootstrap Servers Unreachable",
        description:
          '"Connection to node ... could not be established", timeout, DNS failure, or no brokers available.',
        scenario:
          "Target bootstrap host/port is wrong or unreachable from the Kafka Connect/replication runtime.",
        troubleshoot:
          "Test each bootstrap endpoint from the runtime network. Verify host:port format, DNS, firewall, broker listener/advertised.listeners, and that the port matches the selected security protocol.",
        preventiveMeasure:
          "Use at least two valid bootstrap servers where available and validate them before saving the destination.",
      },
      {
        title: "Security Protocol / SASL Mechanism Mismatch",
        description:
          "Authentication handshake fails; common symptoms include SASL authentication failure or unexpected protocol response.",
        scenario:
          "Configured PLAINTEXT/SSL/SASL_PLAINTEXT/SASL_SSL or SASL mechanism does not match the target broker listener.",
        troubleshoot:
          "Confirm the broker listener's security.protocol and SASL mechanism, then align the connector settings and credentials. Do not fix an auth mismatch by disabling TLS in production.",
        preventiveMeasure:
          "Populate security options from an approved Kafka connection profile and validate authentication during Test Connection.",
      },
      {
        title: "TLS Truststore / Certificate / Hostname Validation Failure",
        description:
          "SSLHandshakeException, PKIX path building failed, certificate unknown, or hostname verification failure.",
        scenario:
          "The runtime does not trust the broker certificate, truststore type/path/password is wrong, client certificate is missing for mTLS, or broker hostname does not match certificate SAN.",
        troubleshoot:
          "Verify truststore/keystore files exist inside the runtime, types/passwords are correct, CA chain is trusted, and bootstrap hostname matches the certificate. Use endpoint-identification bypass only as a controlled UAT exception.",
        preventiveMeasure:
          "Mount and rotate Kafka certificates through managed secrets; keep hostname verification enabled by default.",
      },
      {
        title: "Kafka Authorization / ACL Denied",
        description:
          "Topic authorization failed / cluster authorization failed / not authorized to READ, WRITE, DESCRIBE, or CREATE.",
        scenario:
          "The connector principal authenticates successfully but lacks required ACLs on source/target topics or internal topics.",
        troubleshoot:
          "Identify the principal and denied operation from logs. Grant the minimum required Kafka ACLs for the intended topics/consumer groups/internal topics, then retry.",
        preventiveMeasure:
          "Provision ACLs together with connector onboarding and test authorization separately from authentication.",
      },
      {
        title: "Mirror Topic Filter or Replication Policy Produces Unexpected Topic",
        description:
          "Expected target topic is missing, or topic appears under a different prefixed name.",
        scenario:
          "Topic include/exclude rules do not match, refresh is disabled, or the replication policy changes the target topic name.",
        troubleshoot:
          "Check topic selection patterns and the configured replication policy. With identity policy the name remains the same; with default policy the remote alias can be added. Confirm the actual topic on the target cluster.",
        preventiveMeasure:
          "Show the resolved target topic name in the UI before creation and test topic filtering with a small UAT topic.",
      },
      {
        title: "Flat JSON Transformation Service Not Running",
        description:
          "Normal Debezium topic has data, but the Flat JSON destination topic stops receiving new transformed records.",
        scenario:
          "In this platform design, Flat JSON is handled by an external service; that service is stopped, unhealthy, misconfigured, or cannot reach source/target Kafka.",
        troubleshoot:
          "Check external service health/logs, source and destination bootstrap connectivity, consumer group lag, and target produce errors. Restart only after identifying the cause.",
        preventiveMeasure:
          "Monitor the Flat JSON service independently from Kafka Connect and expose its health/lag in operational monitoring.",
      },
    ],
  },
];

const TROUBLESHOOTING_CONNECTOR_DETAILS: TroubleshootingDetailEntry[] =
  TROUBLESHOOTING_CONNECTOR_GUIDES.flatMap((guide) =>
    guide.details.map((detail, detailIndex) => ({
      guideId: guide.id,
      guideTitle: guide.title,
      detail,
      detailIndex,
    }))
  );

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
  const [activeTab, setActiveTab] = useState<
    "guide" | "reference" | "implementation" | "troubleshooting"
  >("guide");
  const [activeTroubleshootingTab, setActiveTroubleshootingTab] = useState<
    "database" | "connector"
  >("database");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(null);
  const [copiedQueryId, setCopiedQueryId] = useState<string | null>(null);
  const [selectedUserGuideDetailIndex, setSelectedUserGuideDetailIndex] = useState<number | null>(
    null
  );
  const [selectedTroubleshootingDetailIndex, setSelectedTroubleshootingDetailIndex] = useState<
    number | null
  >(null);
  const [selectedTroubleshootingDetailSource, setSelectedTroubleshootingDetailSource] =
    useState<TroubleshootingDetailSource | null>(null);

  const guidelineGroups =
    activeTab === "guide"
      ? USER_GUIDES
      : activeTab === "reference"
        ? FIELD_REFERENCES
        : activeTab === "implementation"
          ? IMPLEMENTATION_GUIDES
          : activeTroubleshootingTab === "database"
            ? TROUBLESHOOTING_DATABASE_GUIDES
            : TROUBLESHOOTING_CONNECTOR_GUIDES;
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
    try {
      await copyTextToClipboard(query);
      setCopiedQueryId(guideId);
    } catch {
      setCopiedQueryId(null);
    }
  };

  const selectedUserGuideDetail =
    selectedUserGuideDetailIndex === null
      ? null
      : (USER_GUIDE_DETAILS[selectedUserGuideDetailIndex] ?? null);
  const troubleshootingDetailEntries =
    selectedTroubleshootingDetailSource === "connector"
      ? TROUBLESHOOTING_CONNECTOR_DETAILS
      : TROUBLESHOOTING_DATABASE_DETAILS;
  const selectedTroubleshootingDetail =
    selectedTroubleshootingDetailIndex === null
      ? null
      : (troubleshootingDetailEntries[selectedTroubleshootingDetailIndex] ?? null);

  const openUserGuideDetail = (guideId: string, detailIndex: number) => {
    const userGuideDetailIndex = USER_GUIDE_DETAILS.findIndex(
      (entry) => entry.guideId === guideId && entry.detailIndex === detailIndex
    );

    if (userGuideDetailIndex >= 0) setSelectedUserGuideDetailIndex(userGuideDetailIndex);
  };

  const openTroubleshootingDetail = (guideId: string, detailTitle: string) => {
    const detailSource = activeTroubleshootingTab;
    const detailEntries =
      detailSource === "connector"
        ? TROUBLESHOOTING_CONNECTOR_DETAILS
        : TROUBLESHOOTING_DATABASE_DETAILS;
    const troubleshootingDetailIndex = detailEntries.findIndex(
      (entry) => entry.guideId === guideId && entry.detail.title === detailTitle
    );

    if (troubleshootingDetailIndex >= 0) {
      setSelectedTroubleshootingDetailSource(detailSource);
      setSelectedTroubleshootingDetailIndex(troubleshootingDetailIndex);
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
          <button
            type="button"
            onClick={() => setActiveTab("troubleshooting")}
            className={cn(
              "min-h-[29px] rounded-[10px] px-2 py-1 text-sm leading-5 font-medium transition-colors",
              activeTab === "troubleshooting"
                ? "bg-card text-general-foreground shadow-sm"
                : "text-general-foreground hover:bg-card/50"
            )}
          >
            Troubleshooting
          </button>
        </div>

        <form className="relative w-full md:w-80" onSubmit={handleSearchSubmit}>
          <Input
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder={
              activeTab === "troubleshooting" ? "Search troubleshoot..." : "Search references..."
            }
            className="border-general-border bg-general-input placeholder:text-general-muted-foreground h-9 rounded-lg px-3 pr-9 text-sm leading-5 shadow-xs"
          />
          <button
            type="submit"
            aria-label={
              activeTab === "troubleshooting" ? "Search troubleshoot" : "Search references"
            }
            className="text-general-muted-foreground hover:bg-general-secondary hover:text-general-foreground absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {activeTab === "troubleshooting" && (
        <div className="border-general-border flex items-center gap-5 border-b">
          <button
            type="button"
            onClick={() => setActiveTroubleshootingTab("database")}
            className={cn(
              "text-general-muted-foreground inline-flex items-center gap-1.5 border-b-2 px-1 pb-2 text-sm leading-5 font-medium transition-colors",
              activeTroubleshootingTab === "database"
                ? "text-general-destructive border-general-destructive"
                : "hover:text-general-foreground border-transparent"
            )}
            aria-pressed={activeTroubleshootingTab === "database"}
          >
            <Database className="h-4 w-4" />
            Database Error
          </button>
          <button
            type="button"
            onClick={() => setActiveTroubleshootingTab("connector")}
            className={cn(
              "text-general-muted-foreground inline-flex items-center gap-1.5 border-b-2 px-1 pb-2 text-sm leading-5 font-medium transition-colors",
              activeTroubleshootingTab === "connector"
                ? "text-general-destructive border-general-destructive"
                : "hover:text-general-foreground border-transparent"
            )}
            aria-pressed={activeTroubleshootingTab === "connector"}
          >
            <Cable className="h-4 w-4" />
            Connector Error
          </button>
        </div>
      )}

      <div className="space-y-4">
        {filteredGuidelines.map((guide) => {
          const Icon = guide.icon;
          const isTroubleshootingTab = activeTab === "troubleshooting";
          const isInteractiveGuide =
            activeTab === "guide" &&
            (guide.id === "login" ||
              guide.id === "dashboard" ||
              guide.id === "source" ||
              guide.id === "destination" ||
              guide.id === "operation" ||
              guide.id === "verification" ||
              guide.id === "troubleshooting");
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
              className={cn(
                "border-general-border bg-card hover:border-unofficial-border-3 rounded-xl border transition-colors",
                isTroubleshootingTab ? "p-5" : "p-6"
              )}
            >
              <div
                className={cn(
                  "flex flex-col gap-4 md:flex-row md:items-start md:justify-between",
                  isTroubleshootingTab ? "min-h-9 md:items-center" : "min-h-14"
                )}
              >
                <div className="flex min-w-0 items-start gap-4">
                  {isTroubleshootingTab ? (
                    guide.badges && guide.badges.length > 0 ? (
                      <div className="flex shrink-0 items-center">
                        {guide.badges.map((badge) => (
                          <span
                            key={`${guide.id}-${badge.label}`}
                            className={cn(
                              "text-general-primary-foreground ring-card -ml-2 flex h-8 w-8 items-center justify-center rounded-full text-xs leading-4 font-semibold ring-2 first:ml-0",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        ))}
                      </div>
                    ) : Icon ? (
                      <div className="bg-general-table-striped text-general-destructive flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <Icon className="h-4 w-4" />
                      </div>
                    ) : null
                  ) : guide.badge ? (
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
                    {!isTroubleshootingTab && (
                      <p className="text-general-muted-foreground text-sm leading-5 font-normal tracking-[0.025px]">
                        <HighlightedText text={guide.description} query={searchQuery} />
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={searchIsActive}
                  onClick={() => setExpandedGuideId(expanded ? null : guide.id)}
                  className={cn(
                    "bg-general-secondary text-general-foreground hover:bg-unofficial-accent-2 w-full justify-center gap-2 rounded-lg px-5 text-sm font-medium shadow-none disabled:opacity-100",
                    isTroubleshootingTab ? "h-9 md:w-32" : "h-10 md:w-36"
                  )}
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
                      {details.map((detail, index) => {
                        const isTroubleshootingDetailInteractive =
                          isTroubleshootingTab &&
                          Boolean(
                            detail.scenario ||
                            detail.troubleshoot ||
                            detail.troubleshootSteps ||
                            detail.preventiveMeasure
                          );
                        const isDetailInteractive =
                          isInteractiveGuide || isTroubleshootingDetailInteractive;

                        const openDetail = () => {
                          if (isInteractiveGuide) {
                            openUserGuideDetail(guide.id, index);
                          } else if (isTroubleshootingDetailInteractive) {
                            openTroubleshootingDetail(guide.id, detail.title);
                          }
                        };

                        return (
                          <li
                            key={`${guide.id}-${detail.title}`}
                            role={isDetailInteractive ? "button" : undefined}
                            tabIndex={isDetailInteractive ? 0 : undefined}
                            aria-haspopup={isDetailInteractive ? "dialog" : undefined}
                            onClick={isDetailInteractive ? openDetail : undefined}
                            onKeyDown={
                              isDetailInteractive
                                ? (event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                      event.preventDefault();
                                      openDetail();
                                    }
                                  }
                                : undefined
                            }
                            className={cn(
                              "border-general-border bg-card hover:border-general-primary min-h-40 w-full rounded-xl border p-6 transition-colors md:w-[326px]",
                              isDetailInteractive &&
                                "focus-visible:ring-focus-ring cursor-pointer focus-visible:ring-2 focus-visible:outline-none"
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
                        );
                      })}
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

      <TroubleshootingDetailDialog
        category={selectedTroubleshootingDetail?.guideTitle ?? ""}
        detail={selectedTroubleshootingDetail?.detail ?? null}
        detailIndex={selectedTroubleshootingDetailIndex}
        detailCount={troubleshootingDetailEntries.length}
        previousTitle={
          selectedTroubleshootingDetailIndex !== null && selectedTroubleshootingDetailIndex > 0
            ? troubleshootingDetailEntries[selectedTroubleshootingDetailIndex - 1]?.detail.title
            : undefined
        }
        nextTitle={
          selectedTroubleshootingDetailIndex !== null
            ? troubleshootingDetailEntries[selectedTroubleshootingDetailIndex + 1]?.detail.title
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTroubleshootingDetailSource(null);
            setSelectedTroubleshootingDetailIndex(null);
          }
        }}
        onNavigate={setSelectedTroubleshootingDetailIndex}
      />

      <UserGuideDetailDialog
        category={selectedUserGuideDetail?.guideCategory ?? ""}
        detail={selectedUserGuideDetail?.detail ?? null}
        detailIndex={selectedUserGuideDetailIndex}
        detailCount={USER_GUIDE_DETAILS.length}
        previousTitle={
          selectedUserGuideDetailIndex !== null && selectedUserGuideDetailIndex > 0
            ? USER_GUIDE_DETAILS[selectedUserGuideDetailIndex - 1]?.detail.title
            : undefined
        }
        nextTitle={
          selectedUserGuideDetailIndex !== null
            ? USER_GUIDE_DETAILS[selectedUserGuideDetailIndex + 1]?.detail.title
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) setSelectedUserGuideDetailIndex(null);
        }}
        onNavigate={setSelectedUserGuideDetailIndex}
      />
    </section>
  );
}
