import { useMemo, useState } from "react";

import {
  FIELD_REFERENCES,
  IMPLEMENTATION_GUIDES,
  REFERENCE_SECTIONS_BY_ID,
  TROUBLESHOOTING_CONNECTOR_DETAILS,
  TROUBLESHOOTING_CONNECTOR_GUIDES,
  TROUBLESHOOTING_DATABASE_DETAILS,
  TROUBLESHOOTING_DATABASE_GUIDES,
  USER_GUIDE_DETAILS,
  USER_GUIDES,
} from "./guideline-content";
import type {
  FilteredGuidelineGroup,
  GuidelineTab,
  ReferenceRow,
  ReferenceSection,
  TroubleshootingDetailSource,
  TroubleshootingTab,
} from "./guideline.types";

export function useGuidelineNavigation() {
  const [activeTab, setActiveTab] = useState<GuidelineTab>("guide");
  const [activeTroubleshootingTab, setActiveTroubleshootingTab] =
    useState<TroubleshootingTab>("database");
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

  const guidelineGroups = getGuidelineGroups(activeTab, activeTroubleshootingTab);
  const filteredGuidelines = useMemo(
    () => filterGuidelines(guidelineGroups, searchQuery),
    [guidelineGroups, searchQuery]
  );
  const searchIsActive = searchQuery.trim().length > 0;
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

  return {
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
    submitSearch() {
      setSearchQuery(searchInput.trim());
      setExpandedGuideId(null);
    },
    changeSearch(value: string) {
      setSearchInput(value);
      if (!value.trim()) setSearchQuery("");
    },
    openUserGuideDetail(guideId: string, detailIndex: number) {
      const index = USER_GUIDE_DETAILS.findIndex(
        (entry) => entry.guideId === guideId && entry.detailIndex === detailIndex
      );
      if (index >= 0) setSelectedUserGuideDetailIndex(index);
    },
    closeUserGuideDetail() {
      setSelectedUserGuideDetailIndex(null);
    },
    openTroubleshootingDetail(guideId: string, detailTitle: string) {
      const source = activeTroubleshootingTab;
      const entries =
        source === "connector"
          ? TROUBLESHOOTING_CONNECTOR_DETAILS
          : TROUBLESHOOTING_DATABASE_DETAILS;
      const index = entries.findIndex(
        (entry) => entry.guideId === guideId && entry.detail.title === detailTitle
      );
      if (index >= 0) {
        setSelectedTroubleshootingDetailSource(source);
        setSelectedTroubleshootingDetailIndex(index);
      }
    },
    closeTroubleshootingDetail() {
      setSelectedTroubleshootingDetailSource(null);
      setSelectedTroubleshootingDetailIndex(null);
    },
  };
}

function getGuidelineGroups(activeTab: GuidelineTab, troubleshootingTab: TroubleshootingTab) {
  if (activeTab === "guide") return USER_GUIDES;
  if (activeTab === "reference") return FIELD_REFERENCES;
  if (activeTab === "implementation") return IMPLEMENTATION_GUIDES;
  return troubleshootingTab === "database"
    ? TROUBLESHOOTING_DATABASE_GUIDES
    : TROUBLESHOOTING_CONNECTOR_GUIDES;
}

function filterGuidelines(
  groups: typeof USER_GUIDES,
  searchQuery: string
): readonly FilteredGuidelineGroup[] {
  const normalizedSearch = searchQuery.trim().toLowerCase();

  return groups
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
        ?.map((section) => filterReferenceSection(section, normalizedSearch))
        .filter((section): section is ReferenceSection => section !== null);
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
    .filter(
      (guide) =>
        !normalizedSearch ||
        guide.searchMatchedDetails.length > 0 ||
        Boolean(guide.searchMatchedSections?.some((section) => section.rows.length > 0))
    );
}

function filterReferenceSection(section: ReferenceSection, search: string) {
  if (section.title.toLowerCase().includes(search)) return section;
  const rows = section.rows.filter((row) => rowMatchesSearch(row, search));
  return rows.length > 0 ? { ...section, rows } : null;
}

function rowMatchesSearch(row: ReferenceRow, search: string) {
  return [row.state, row.description, row.helper].some((value) =>
    value.toLowerCase().includes(search)
  );
}
