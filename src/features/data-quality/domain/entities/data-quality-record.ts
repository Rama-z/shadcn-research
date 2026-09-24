export type DataQualityKind = "completeness" | "timeliness" | "validity";

interface DataQualityRecordBase {
  readonly id: number;
  readonly timestamp: number | null;
  readonly filename: string;
  readonly ipSource: string;
  readonly region: string;
  readonly vendor: string;
  readonly category: string;
  readonly neType: string;
}

export interface CompletenessRecord extends DataQualityRecordBase {
  readonly rule: string;
  readonly count: number | null;
  readonly expectedCount: number | null;
  readonly result: number | null;
}

export interface TimelinessRecord extends DataQualityRecordBase {
  readonly ipSource: string;
  readonly createdTime: number | null;
  readonly startTime: number | null;
  readonly endTime: number | null;
  readonly processingTime: number | null;
  readonly endToEndTime: number | null;
}

export interface ValidityRecord extends DataQualityRecordBase {
  readonly ipSource: string;
  readonly count: number | null;
  readonly expectedCount: number | null;
  readonly result: number | null;
}

export interface DataQualityRecordByKind {
  readonly completeness: CompletenessRecord;
  readonly timeliness: TimelinessRecord;
  readonly validity: ValidityRecord;
}
