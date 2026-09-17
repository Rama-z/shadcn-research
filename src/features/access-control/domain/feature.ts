export interface Feature {
  readonly id: number;
  readonly key?: string;
  readonly name: string;
  readonly description?: string;
  readonly category: string;
}

export interface FeatureGroup {
  readonly category: string;
  readonly features: readonly Feature[];
}

export interface FeatureGrant {
  readonly featureId: number;
  readonly featureName: string;
  readonly granted: boolean;
}
