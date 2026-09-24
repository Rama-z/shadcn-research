import type { FeatureGroup } from "../feature";

export interface FeatureCatalogRepository {
  listFeatureGroups(): Promise<readonly FeatureGroup[]>;
}
