export interface MetadataCategory {
  readonly id: string;
  readonly name: string;
}

export interface MetadataReference {
  readonly id: string;
  readonly description: string;
  readonly source: string;
  readonly field: string;
  readonly type: string;
  readonly neName?: string | null;
  readonly remarks?: string | null;
}

export interface MetadataRow {
  readonly id: string;
  readonly vendor: string;
  readonly metric: string;
  readonly identifier: string;
  readonly technology: string;
  readonly neType?: string;
  readonly references?: readonly MetadataReference[];
}

export interface MetadataGroup {
  readonly id: string;
  readonly name: string;
  readonly categories: readonly MetadataCategory[];
  readonly rows: readonly MetadataRow[];
}

export interface MetadataSelection {
  readonly group: MetadataGroup;
  readonly row: MetadataRow;
}

export function findMetadataSelection(
  metadataId: string,
  groups: readonly MetadataGroup[]
): MetadataSelection | undefined {
  for (const group of groups) {
    const row = group.rows.find((candidate) => candidate.id === metadataId);
    if (row) return { group, row };
  }

  return undefined;
}
