export type DataQualityKind = "completeness" | "timeliness" | "validity";

interface DataQualityRecordBase {
  readonly id: number;
  readonly timestamp: number;
  readonly filename: string | null;
  readonly ipSource: string | null;
  readonly region: string;
  readonly vendor: string;
  readonly category: string;
  readonly neType: string;
}

export interface CompletenessRecord extends DataQualityRecordBase {
  readonly rule: string;
  readonly count: number;
  readonly expectedCount: number;
  readonly result: number;
}

export interface TimelinessRecord extends DataQualityRecordBase {
  readonly ipSource: string;
  readonly createdTime: number;
  readonly startTime: number;
  readonly endTime: number;
  readonly processingTime: number;
  readonly endToEndTime: number;
}

export interface ValidityRecord extends DataQualityRecordBase {
  readonly ipSource: string;
  readonly count: number;
  readonly expectedCount: number;
  readonly result: number;
}

export interface DataQualityRecordByKind {
  readonly completeness: CompletenessRecord;
  readonly timeliness: TimelinessRecord;
  readonly validity: ValidityRecord;
}
