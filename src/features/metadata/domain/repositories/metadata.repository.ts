import type { MetadataGroup } from "../entities/metadata-catalog";

export interface MetadataCatalogQuery {
  readonly search: string;
  readonly type?: string;
  readonly vendor?: string;
}

export interface MetadataFormOptions {
  readonly technologies: readonly string[];
  readonly types: readonly string[];
}

export interface CreateMetadataInput {
  readonly technology: string;
  readonly type: string;
  readonly vendor: string;
  readonly outputField: string;
  readonly sourceType: string;
  readonly sourceField: string;
  readonly neName: string;
  readonly remarks: string;
}

export interface UpdateMetadataInput {
  readonly id: string;
  readonly values: CreateMetadataInput;
}

export interface MetadataRepository {
  /** Loads every backend page that belongs to the requested catalogue search. */
  listCatalog(query: MetadataCatalogQuery): Promise<readonly MetadataGroup[]>;
  /** Loads the backend-controlled values used by the metadata form selects. */
  getFormOptions(): Promise<MetadataFormOptions>;
  /** Persists a new metadata reference using the backend wire contract. */
  createMetadata(input: CreateMetadataInput): Promise<void>;
  /** Replaces an existing metadata reference using its backend ID. */
  updateMetadata(id: string, input: CreateMetadataInput): Promise<void>;
  /** Permanently deletes an existing metadata reference using its backend ID. */
  deleteMetadata(id: string): Promise<void>;
}
