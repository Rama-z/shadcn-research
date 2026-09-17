import bannerBg from "@/assets/banner-background.webp";
import { Button, Input } from "@/components";
import { cn } from "@/lib/utils";
import { Cable, ChevronDown, Database, Search, SearchX } from "lucide-react";
import type { FormEvent } from "react";

import { REFERENCE_SECTIONS_BY_ID, USER_GUIDE_DETAILS } from "./guideline-content";
import { copyTextToClipboard } from "./guideline-clipboard";
import { useGuidelineNavigation } from "./guideline-navigation.hook";
import {
  HighlightedText,
  QueryPanel,
  ReferenceSections,
  TroubleshootingDetailDialog,
  UserGuideDetailDialog,
} from "./guideline.components";

export default function GuidelinePage() {
  const {
    activeTab,
    setActiveTab,
    activeTroubleshootingTab,
    setActiveTroubleshootingTab,
    searchInput,
    searchQuery,
    searchIsActive,
    filteredGuidelines,
    expandedGuideId,
    setExpandedGuideId,
    copiedQueryId,
    setCopiedQueryId,
    selectedUserGuideDetailIndex,
    selectedUserGuideDetail,
    setSelectedUserGuideDetailIndex,
    selectedTroubleshootingDetailIndex,
    selectedTroubleshootingDetail,
    troubleshootingDetailEntries,
    setSelectedTroubleshootingDetailIndex,
    submitSearch,
    changeSearch,
    openUserGuideDetail,
    openTroubleshootingDetail,
    closeUserGuideDetail,
    closeTroubleshootingDetail,
  } = useGuidelineNavigation();

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitSearch();
  };

  const handleCopyQuery = async (guideId: string, query: string) => {
    try {
      await copyTextToClipboard(query);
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
            onChange={(event) => changeSearch(event.target.value)}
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
          if (!open) closeTroubleshootingDetail();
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
          if (!open) closeUserGuideDetail();
        }}
        onNavigate={setSelectedUserGuideDetailIndex}
      />
    </section>
  );
}
