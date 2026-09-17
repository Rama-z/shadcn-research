export type FeatureAction = "CREATE" | "READ" | "UPDATE" | "DELETE" | "ACCESS";

export interface LocalFeatureMetadata {
  readonly id: number;
  readonly featureKey: string;
  readonly featureName: string;
  readonly category: string;
  readonly action: FeatureAction;
  readonly description?: string;
}

type LocalFeatureSeed = readonly [
  id: number,
  featureKey: string,
  featureName: string,
  category: string,
  action: FeatureAction,
  description?: string,
];

const registry: readonly LocalFeatureSeed[] = [
  [1, "CREATE_ROLE", "Create Role", "Role Management", "CREATE", "create Role"],
  [2, "UPDATE_ROLE", "Update Role", "Role Management", "UPDATE", "update Role"],
  [3, "READ_ROLE", "Read Role", "Role Management", "READ", "read Role"],
  [4, "DELETE_ROLE", "Delete Role", "Role Management", "DELETE"],
  [5, "CREATE_FEATURE", "Create Feature", "Feature Management", "CREATE", "create Feature"],
  [6, "UPDATE_FEATURE", "Update Feature", "Feature Management", "UPDATE", "update Feature"],
  [7, "READ_FEATURE", "Read Feature", "Feature Management", "READ", "read Feature"],
  [8, "DELETE_FEATURE", "Delete Feature", "Feature Management", "DELETE", "delete Feature"],
  [9, "CREATE_ACTIVITY", "Create Activity", "Activity Log", "CREATE", "create Activity"],
  [10, "READ_ACTIVITY", "Read Activity", "Activity Log", "READ", "read Activity"],
  [11, "CREATE_USER", "Create User", "User Management", "CREATE", "create User"],
  [12, "UPDATE_USER", "Update User", "User Management", "UPDATE", "update User"],
  [13, "DELETE_USER", "Delete User", "User Management", "DELETE", "delete User"],
  [14, "READ_USER", "Read User", "User Management", "READ", "read User"],
  [15, "READ_HOME", "Read Home", "Navigation", "READ", "User Can Access Home Page"],
  [16, "READ_DASHBOARD", "Read Dashboard", "Navigation", "READ", "User Can Access Dashboard Page"],
  [
    17,
    "READ_NEW_DASHBOARD",
    "Read New Dashboard",
    "Navigation",
    "READ",
    "User can access Dashboard Page",
  ],
  [18, "READ_PROFILE", "Read Profile", "Profile", "READ", "User can access profile"],
  [19, "UPDATE_PROFILE", "Update Profile", "Profile", "UPDATE", "User can update profile"],
  [
    20,
    "DATA_REFERENCE_PUBLIC_ROLE",
    "Read Data Reference",
    "Data Management",
    "READ",
    "Enrichment Data Reference (icam & cm)",
  ],
  [
    21,
    "DATA_QUALITY_PUBLIC_ROLE",
    "Read Data Quality",
    "Data Management",
    "READ",
    "All Data Quality Dashboard Feature",
  ],
  [
    22,
    "READ_METADATA",
    "Read Metadata",
    "Data Management",
    "READ",
    "User Can Access Metadata Page",
  ],
  [
    27,
    "CREATE_METADATA",
    "Create Metadata",
    "Data Management",
    "CREATE",
    "User can create metadata",
  ],
  [
    28,
    "UPDATE_METADATA",
    "Update Metadata",
    "Data Management",
    "UPDATE",
    "User can update metadata",
  ],
  [
    29,
    "DELETE_METADATA",
    "Delete Metadata",
    "Data Management",
    "DELETE",
    "User can delete metadata",
  ],
  [
    23,
    "READ_CDC_CONNECTOR",
    "Read CDC Connector",
    "CDC",
    "READ",
    "User Can Access CDC Connector Page",
  ],
  [24, "READ_CDC_SOURCE", "Read CDC Source", "CDC", "READ", "User Can Access CDC Source Page"],
  [
    25,
    "READ_CDC_DESTINATION",
    "Read CDC Destination",
    "CDC",
    "READ",
    "User Can Access CDC Destination Page",
  ],
  [
    26,
    "READ_CDC_GUIDELINE",
    "Read CDC Guideline",
    "CDC",
    "READ",
    "User Can Access CDC Guideline Page",
  ],
];

export const LOCAL_PROJECT_FEATURES: readonly LocalFeatureMetadata[] = registry.map(
  ([id, featureKey, featureName, category, action, description]) => ({
    id,
    featureKey,
    featureName,
    category,
    action,
    ...(description ? { description } : {}),
  })
);

export const normalizeFeatureIdentifier = (value?: string | null) =>
  (value ?? "").trim().toLowerCase().replace(/_/g, " ").replace(/\s+/g, " ");

export const normalizeFeatureKey = (value?: string | null) =>
  (value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export function diagnoseLocalFeatureMapping(feature: {
  readonly key?: string;
  readonly name: string;
}): LocalFeatureMetadata | undefined {
  if (feature.key) {
    const normalizedKey = normalizeFeatureKey(feature.key);
    const keyMatches = LOCAL_PROJECT_FEATURES.filter((local) => local.featureKey === normalizedKey);
    if (keyMatches.length === 1) return keyMatches[0];
  }

  const normalizedName = normalizeFeatureIdentifier(feature.name);
  const nameMatches = LOCAL_PROJECT_FEATURES.filter(
    (local) => normalizeFeatureIdentifier(local.featureName) === normalizedName
  );
  return nameMatches.length === 1 ? nameMatches[0] : undefined;
}
