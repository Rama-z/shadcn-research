export type NavigationIconId =
  "dashboard" | "shield-check" | "database" | "book" | "document" | "settings" | "shield" | "user";

export interface AppRouteEntry {
  readonly path: string;
  readonly label: string;
  readonly breadcrumb: readonly string[];
  readonly requiredAnyOf: readonly string[];
  readonly includeChildren?: boolean;
  readonly navigation?: {
    readonly placement: "main" | "bottom";
    readonly section?: string;
    readonly icon: NavigationIconId;
  };
}

export type NavigableRouteEntry = AppRouteEntry & {
  readonly navigation: NonNullable<AppRouteEntry["navigation"]>;
};

export const routeCatalog: readonly AppRouteEntry[] = [
  {
    path: "/",
    label: "Dashboard",
    breadcrumb: ["Dashboard"],
    requiredAnyOf: ["READ_HOME", "READ_DASHBOARD", "READ_NEW_DASHBOARD"],
    navigation: { placement: "main", section: "DASHBOARD", icon: "dashboard" },
  },
  {
    path: "/data-quality",
    label: "Data Quality",
    breadcrumb: ["Data Management", "Data Quality"],
    requiredAnyOf: ["DATA_QUALITY_PUBLIC_ROLE"],
    navigation: { placement: "main", section: "DATA MANAGEMENT", icon: "shield-check" },
  },
  {
    path: "/metadata",
    label: "Metadata",
    breadcrumb: ["Data Management", "Metadata"],
    requiredAnyOf: ["READ_METADATA"],
    includeChildren: true,
    navigation: { placement: "main", section: "DATA MANAGEMENT", icon: "database" },
  },
  {
    path: "/reference",
    label: "Reference",
    breadcrumb: ["Data Management", "Reference"],
    requiredAnyOf: ["DATA_REFERENCE_PUBLIC_ROLE"],
    navigation: { placement: "main", section: "DATA MANAGEMENT", icon: "book" },
  },
  {
    path: "/cdc-connector",
    label: "CDC Connector",
    breadcrumb: ["CDC", "CDC Connector"],
    requiredAnyOf: ["READ_CDC_CONNECTOR"],
    includeChildren: true,
    navigation: { placement: "main", section: "CDC", icon: "database" },
  },
  {
    path: "/cdc-connector/source",
    label: "Source",
    breadcrumb: ["CDC", "CDC Connector", "Source"],
    requiredAnyOf: ["READ_CDC_SOURCE"],
  },
  {
    path: "/cdc-connector/destination",
    label: "Destination",
    breadcrumb: ["CDC", "CDC Connector", "Destination"],
    requiredAnyOf: ["READ_CDC_DESTINATION"],
  },
  {
    path: "/cdc-guideline",
    label: "Guidelines",
    breadcrumb: ["CDC", "CDC Guideline"],
    requiredAnyOf: ["READ_CDC_GUIDELINE"],
    navigation: { placement: "main", section: "CDC", icon: "document" },
  },
  {
    path: "/activity-log",
    label: "Activity Log",
    breadcrumb: ["Monitoring", "Activity Log"],
    requiredAnyOf: ["READ_ACTIVITY"],
    navigation: { placement: "main", section: "MONITORING", icon: "document" },
  },
  {
    path: "/feature-management",
    label: "Feature Management",
    breadcrumb: ["Configuration", "Feature Management"],
    requiredAnyOf: ["READ_FEATURE"],
    navigation: { placement: "main", section: "CONFIGURATION", icon: "settings" },
  },
  {
    path: "/roles",
    label: "Roles Management",
    breadcrumb: ["User Management", "Roles"],
    requiredAnyOf: ["READ_ROLE"],
    navigation: { placement: "main", section: "CONFIGURATION", icon: "shield" },
  },
  {
    path: "/users",
    label: "User Management",
    breadcrumb: ["User Management", "Users"],
    requiredAnyOf: ["READ_USER"],
    navigation: { placement: "main", section: "CONFIGURATION", icon: "user" },
  },
  {
    path: "/settings",
    label: "Settings",
    breadcrumb: ["Settings"],
    requiredAnyOf: ["READ_PROFILE"],
    navigation: { placement: "bottom", icon: "settings" },
  },
  {
    path: "/permissions",
    label: "Permissions",
    breadcrumb: ["User Management", "Permissions"],
    requiredAnyOf: ["READ_ROLE"],
  },
] as const;

export const routePolicies = routeCatalog.map(({ path, requiredAnyOf, includeChildren }) => ({
  path,
  requiredAnyOf,
  ...(includeChildren ? { includeChildren } : {}),
}));

export const navigableRoutes = routeCatalog.filter((entry): entry is NavigableRouteEntry =>
  Boolean(entry.navigation)
);

export function findRouteEntry(pathname: string) {
  return routeCatalog.find((entry) => entry.path === pathname);
}
