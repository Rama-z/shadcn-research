export type ReferenceNetwork = "2g" | "4g" | "5g";

export interface Reference2GRecord {
  readonly id: number;
  readonly date: string;
  readonly vendor: string;
  readonly cellName: string;
  readonly siteId: string;
  readonly siteName: string;
  readonly bscName: string;
  readonly lac: string;
  readonly ci: string;
  readonly neId: string;
  readonly cellNameAlias: string;
  readonly updatedAt: string;
  readonly meid: string;
}

export interface Reference4GRecord {
  readonly id: number;
  readonly date: string;
  readonly vendor: string;
  readonly cellName: string;
  readonly siteId: string;
  readonly siteName: string;
  readonly enodebId: string;
  readonly enodebName: string;
  readonly tac: string;
  readonly ci: string;
  readonly neId: string;
  readonly cellNameAlias: string;
  readonly updatedAt: string;
}

export interface Reference5GRecord {
  readonly id: number;
  readonly date: string;
  readonly vendor: string;
  readonly cellName: string;
  readonly siteId: string;
  readonly siteName: string;
  readonly gnodebId: string;
  readonly gnodebName: string;
  readonly tac: string;
  readonly ci: string;
  readonly neId: string;
  readonly cellNameAlias: string;
  readonly updatedAt: string;
}

export interface CmZteRecord {
  readonly id: string;
  readonly cellIdentity: string;
  readonly userLabel: string;
  readonly updatedAt: string;
  readonly gbtsSiteManager: string;
  readonly gbssFunction: string;
  readonly ggsmCell: string;
}

export type ReferenceRecordByNetwork = {
  readonly "2g": Reference2GRecord;
  readonly "4g": Reference4GRecord;
  readonly "5g": Reference5GRecord;
};
