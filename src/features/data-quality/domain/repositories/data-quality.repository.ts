import type { DataQualityKind, DataQualityRecordByKind } from "../entities/data-quality-record";

export type DataQualitySortDirection = "asc" | "desc";

export type DataQualitySortField =
  | "timestamp"
  | "filename"
  | "ipSource"
  | "region"
  | "vendor"
  | "category"
  | "neType"
  | "rule"
  | "count"
  | "expectedCount"
  | "result"
  | "createdTime"
  | "startTime"
  | "endTime"
  | "processingTime"
  | "endToEndTime";

export type DataQualityFilterField = "region" | "vendor" | "category" | "neType" | "rule";

export interface DataQualityListQuery {
  readonly kind: DataQualityKind;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly search: string;
  readonly sort?: {
    readonly field: DataQualitySortField;
    readonly direction: DataQualitySortDirection;
  };
  readonly fromTimestamp?: number;
  readonly toTimestamp?: number;
  readonly filters: Partial<Record<DataQualityFilterField, readonly string[]>>;
}

export interface DataQualityPageByKind<K extends DataQualityKind> {
  readonly kind: K;
  readonly entries: readonly DataQualityRecordByKind[K][];
  readonly totalPages: number;
  readonly totalEntries: number;
}

export type DataQualityPage = {
  [K in DataQualityKind]: DataQualityPageByKind<K>;
}[DataQualityKind];

export interface DataQualityRepository {
  list(query: DataQualityListQuery): Promise<DataQualityPage>;
  listRegions(): Promise<readonly string[]>;
}
