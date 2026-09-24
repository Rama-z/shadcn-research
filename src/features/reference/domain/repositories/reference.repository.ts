import type {
  CmZteRecord,
  ReferenceNetwork,
  ReferenceRecordByNetwork,
} from "../entities/reference-record";

export type ReferenceFilterKeyByNetwork = {
  readonly "2g": "siteId" | "neid" | "lac" | "ci";
  readonly "4g": "enodebId" | "neid" | "ci";
  readonly "5g": "gnodebId" | "neid" | "ci";
};

export type ReferenceFilterKey<N extends ReferenceNetwork = ReferenceNetwork> =
  ReferenceFilterKeyByNetwork[N];

export type CmZteFilterKey = "cellIdentity" | "gbtsSiteManager" | "gbssFunction" | "ggsmCell";

export interface ReferenceListQuery {
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly search: string;
  readonly sort?: {
    readonly field: string;
    readonly direction: "asc" | "desc";
  };
  readonly fromTimestamp?: number;
  readonly toTimestamp?: number;
  readonly filters: Readonly<Record<string, string>>;
}

export interface ReferenceNetworkPageByNetwork<N extends ReferenceNetwork> {
  readonly network: N;
  readonly entries: readonly ReferenceRecordByNetwork[N][];
  readonly totalPages: number;
  readonly totalEntries: number;
}

export type ReferenceNetworkPage = {
  [N in ReferenceNetwork]: ReferenceNetworkPageByNetwork<N>;
}[ReferenceNetwork];

export interface CmZtePage {
  readonly entries: readonly CmZteRecord[];
  readonly totalPages: number;
  readonly totalEntries: number;
}

export interface ReferenceFilterQuery {
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly search: string;
}

export interface ReferenceFilterPage {
  readonly values: readonly string[];
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly totalEntries: number;
}

export interface ReferenceRepository {
  listNetwork<N extends ReferenceNetwork>(
    network: N,
    query: ReferenceListQuery
  ): Promise<ReferenceNetworkPage>;
  listCmZte(query: ReferenceListQuery): Promise<CmZtePage>;
  listNetworkFilter<N extends ReferenceNetwork>(
    network: N,
    key: ReferenceFilterKey<N>,
    query: ReferenceFilterQuery
  ): Promise<ReferenceFilterPage>;
  listCmZteFilter(key: CmZteFilterKey, query: ReferenceFilterQuery): Promise<ReferenceFilterPage>;
}
