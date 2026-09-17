import { Button } from "@/components";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowRight, Check, Copy } from "lucide-react";

import type { GuidelineDetail, ReferenceRow, ReferenceSection } from "./guideline.types";

type HighlightedTextProps = {
  text: string;
  query: string;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function HighlightedText({ text, query }: HighlightedTextProps) {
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

function getReferenceBadgeClass(tone: ReferenceRow["tone"]) {
  if (tone === "success") return "bg-semantic-success text-semantic-success-foreground";
  if (tone === "warning") return "bg-semantic-warning text-semantic-warning-foreground";
  if (tone === "error") return "bg-semantic-error text-semantic-error-foreground";

  return "bg-general-secondary text-general-foreground";
}

export function ReferenceSections({
  sections,
  query,
}: {
  sections: readonly ReferenceSection[];
  query: string;
}) {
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

export function QueryPanel({ query, searchQuery, copied, onCopy }: QueryPanelProps) {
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

export function UserGuideDetailDialog({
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

export function TroubleshootingDetailDialog({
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
