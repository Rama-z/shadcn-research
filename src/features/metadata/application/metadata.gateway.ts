import type { MetadataGroup } from "../domain/metadata-catalog";

export interface MetadataCatalogQuery {
  readonly search: string;
}

export interface MetadataGateway {
  /** Loads every backend page that belongs to the requested catalogue search. */
  listCatalog(query: MetadataCatalogQuery): Promise<readonly MetadataGroup[]>;
}
