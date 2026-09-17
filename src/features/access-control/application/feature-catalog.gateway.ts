import type { FeatureGroup } from "../domain/feature";

export interface FeatureCatalogGateway {
  listFeatureGroups(): Promise<readonly FeatureGroup[]>;
}
