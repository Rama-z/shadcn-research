import type { LocalFeature } from "./access-control.types";

export const ACCESS_CONTROL_SUPERUSER_ROLES = ["Key User"];

export const LOCAL_PROJECT_FEATURES: LocalFeature[] = [
  {
    id: 1,
    description: "create Role",
    featureKey: "CREATE_ROLE",
    featureName: "Create Role",
    category: "Role Management",
    action: "CREATE",
  },
  {
    id: 2,
    description: "update Role",
    featureKey: "UPDATE_ROLE",
    featureName: "Update Role",
    category: "Role Management",
    action: "UPDATE",
  },
  {
    id: 3,
    description: "read Role",
    featureKey: "READ_ROLE",
    featureName: "Read Role",
    category: "Role Management",
    action: "READ",
    frontendUrl: "/roles",
  },
  {
    id: 4,
    description: null,
    featureKey: "DELETE_ROLE",
    featureName: "Delete Role",
    category: "Role Management",
    action: "DELETE",
  },
  {
    id: 5,
    description: "create Feature",
    featureKey: "CREATE_FEATURE",
    featureName: "Create Feature",
    category: "Feature Management",
    action: "CREATE",
  },
  {
    id: 6,
    description: "update Feature",
    featureKey: "UPDATE_FEATURE",
    featureName: "Update Feature",
    category: "Feature Management",
    action: "UPDATE",
  },
  {
    id: 7,
    description: "read Feature",
    featureKey: "READ_FEATURE",
    featureName: "Read Feature",
    category: "Feature Management",
    action: "READ",
    frontendUrl: "/feature-management",
  },
  {
    id: 8,
    description: "delete Feature",
    featureKey: "DELETE_FEATURE",
    featureName: "Delete Feature",
    category: "Feature Management",
    action: "DELETE",
  },
  {
    id: 9,
    description: "create Activity",
    featureKey: "CREATE_ACTIVITY",
    featureName: "Create Activity",
    category: "Activity Log",
    action: "CREATE",
  },
  {
    id: 10,
    description: "read Activity",
    featureKey: "READ_ACTIVITY",
    featureName: "Read Activity",
    category: "Activity Log",
    action: "READ",
    frontendUrl: "/activity-log",
  },
  {
    id: 11,
    description: "create User",
    featureKey: "CREATE_USER",
    featureName: "Create User",
    category: "User Management",
    action: "CREATE",
  },
  {
    id: 12,
    description: "update User",
    featureKey: "UPDATE_USER",
    featureName: "Update User",
    category: "User Management",
    action: "UPDATE",
  },
  {
    id: 13,
    description: "delete User",
    featureKey: "DELETE_USER",
    featureName: "Delete User",
    category: "User Management",
    action: "DELETE",
  },
  {
    id: 14,
    description: "read User",
    featureKey: "READ_USER",
    featureName: "Read User",
    category: "User Management",
    action: "READ",
    frontendUrl: "/users",
  },
  {
    id: 15,
    description: "User Can Access Home Page",
    featureKey: "READ_HOME",
    featureName: "Read Home",
    category: "Navigation",
    action: "READ",
    frontendUrl: "/",
  },
  {
    id: 16,
    description: "User Can Access Dashboard Page",
    featureKey: "READ_DASHBOARD",
    featureName: "Read Dashboard",
    category: "Navigation",
    action: "READ",
    frontendUrl: "/",
  },
  {
    id: 17,
    description: "USer can access Dashboard Page",
    featureKey: "READ_NEW_DASHBOARD",
    featureName: "Read New Dashboard",
    category: "Navigation",
    action: "READ",
    frontendUrl: "/",
  },
  {
    id: 18,
    description: "USer can access profile",
    featureKey: "READ_PROFILE",
    featureName: "Read Profile",
    category: "Profile",
    action: "READ",
    frontendUrl: "/settings",
  },
  {
    id: 19,
    description: "User can update profile",
    featureKey: "UPDATE_PROFILE",
    featureName: "Update Profile",
    category: "Profile",
    action: "UPDATE",
    frontendUrl: "/settings",
  },
  {
    id: 20,
    description: "Enrichment Data Reference (icam & cm)",
    featureKey: "DATA_REFERENCE_PUBLIC_ROLE",
    featureName: "Read Data Reference",
    category: "Data Management",
    action: "READ",
    frontendUrl: "/reference",
  },
  {
    id: 21,
    description: "All Data Quality Dashboard Feature",
    featureKey: "DATA_QUALITY_PUBLIC_ROLE",
    featureName: "Read Data Quality",
    category: "Data Management",
    action: "READ",
    frontendUrl: "/data-quality",
  },
  {
    id: 22,
    description: "User Can Access Metadata Page",
    featureKey: "READ_METADATA",
    featureName: "Read Metadata",
    category: "Data Management",
    action: "READ",
    frontendUrl: "/metadata",
  },
  {
    id: 27,
    description: "User can create metadata",
    featureKey: "CREATE_METADATA",
    featureName: "Create Metadata",
    category: "Data Management",
    action: "CREATE",
  },
  {
    id: 28,
    description: "User can update metadata",
    featureKey: "UPDATE_METADATA",
    featureName: "Update Metadata",
    category: "Data Management",
    action: "UPDATE",
  },
  {
    id: 29,
    description: "User can delete metadata",
    featureKey: "DELETE_METADATA",
    featureName: "Delete Metadata",
    category: "Data Management",
    action: "DELETE",
  },
  {
    id: 23,
    description: "User Can Access CDC Connector Page",
    featureKey: "READ_CDC_CONNECTOR",
    featureName: "Read CDC Connector",
    category: "CDC",
    action: "READ",
    frontendUrl: "/cdc-connector",
  },
  {
    id: 24,
    description: "User Can Access CDC Source Page",
    featureKey: "READ_CDC_SOURCE",
    featureName: "Read CDC Source",
    category: "CDC",
    action: "READ",
    frontendUrl: "/cdc-connector/source",
  },
  {
    id: 25,
    description: "User Can Access CDC Destination Page",
    featureKey: "READ_CDC_DESTINATION",
    featureName: "Read CDC Destination",
    category: "CDC",
    action: "READ",
    frontendUrl: "/cdc-connector/destination",
  },
  {
    id: 26,
    description: "User Can Access CDC Guideline Page",
    featureKey: "READ_CDC_GUIDELINE",
    featureName: "Read CDC Guideline",
    category: "CDC",
    action: "READ",
    frontendUrl: "/cdc-guideline",
  },
];

export const FEATURE_CATEGORIES = Array.from(
  new Set(LOCAL_PROJECT_FEATURES.map((feature) => feature.category))
);

export const normalizeFeatureIdentifier = (value?: string | null) =>
  (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ");

const normalizeFeatureSubject = (value?: string | null) =>
  normalizeFeatureIdentifier(value).replace(/^(create|read|update|delete)\s+/i, "");

export const normalizeFeatureKey = (value?: string | null) =>
  (value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export const findLocalProjectFeature = (feature: {
  featureKey?: string | null;
  featureName?: string | null;
  name?: string | null;
}) => {
  const candidateKeys = [feature.featureKey, feature.name].filter(Boolean);
  const candidateNames = [feature.featureName, feature.name].filter(Boolean);

  const keyMatch = LOCAL_PROJECT_FEATURES.find((localFeature) =>
    candidateKeys.some((candidate) => normalizeFeatureKey(candidate) === localFeature.featureKey)
  );

  if (keyMatch) {
    return keyMatch;
  }

  const exactNameMatch = LOCAL_PROJECT_FEATURES.find((localFeature) =>
    candidateNames.some(
      (candidate) =>
        normalizeFeatureIdentifier(candidate) === normalizeFeatureIdentifier(localFeature.featureName)
    )
  );

  if (exactNameMatch) {
    return exactNameMatch;
  }

  const subjectMatches = LOCAL_PROJECT_FEATURES.filter((localFeature) =>
    candidateNames.some(
      (candidate) =>
        normalizeFeatureSubject(candidate) === normalizeFeatureSubject(localFeature.featureName)
    )
  );

  return subjectMatches.length === 1 ? subjectMatches[0] : undefined;
};

export const getLocalReadFeaturesByPath = (path: string) => {
  const normalizedPath = path === "" ? "/" : path;

  return LOCAL_PROJECT_FEATURES.filter(
    (feature) =>
      feature.action === "READ" &&
      feature.frontendUrl &&
      (normalizedPath === feature.frontendUrl ||
        (feature.frontendUrl !== "/" && normalizedPath.startsWith(`${feature.frontendUrl}/`)))
  );
};
