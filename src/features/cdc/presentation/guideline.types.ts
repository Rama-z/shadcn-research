import type { ComponentType } from "react";

export type GuidelineTab = "guide" | "reference" | "implementation" | "troubleshooting";
export type TroubleshootingTab = "database" | "connector";

export interface GuidelineDetail {
  readonly title: string;
  readonly description: string;
  readonly modalTitle?: string;
  readonly modalDescription?: string;
  readonly steps?: readonly string[];
  readonly scenario?: string;
  readonly troubleshoot?: string;
  readonly troubleshootSteps?: readonly string[];
  readonly preventiveMeasure?: string;
}

export interface GuidelineGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly modalCategory?: string;
  readonly icon?: ComponentType<{ className?: string }>;
  readonly badge?: { readonly label: string; readonly className: string };
  readonly badges?: readonly { readonly label: string; readonly className: string }[];
  readonly details: readonly GuidelineDetail[];
  readonly query?: string;
  readonly showGuidanceCount?: boolean;
}

export interface ReferenceRow {
  readonly state: string;
  readonly description: string;
  readonly helper: string;
  readonly tone?: "default" | "success" | "warning" | "error";
}

export interface ReferenceSection {
  readonly title: string;
  readonly rows: readonly ReferenceRow[];
}

export interface UserGuideDetailEntry {
  readonly guideId: string;
  readonly guideCategory: string;
  readonly detailIndex: number;
  readonly detail: GuidelineDetail;
}

export interface TroubleshootingDetailEntry {
  readonly guideId: string;
  readonly guideTitle: string;
  readonly detail: GuidelineDetail;
}

export type TroubleshootingDetailSource = TroubleshootingTab;

export interface FilteredGuidelineGroup extends GuidelineGroup {
  readonly searchMatchedDetails: readonly GuidelineDetail[];
  readonly searchMatchedSections?: readonly ReferenceSection[];
}
