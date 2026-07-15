import {
  ACCESS_CONTROL_SUPERUSER_USERNAMES,
  findLocalProjectFeature,
  getLocalReadFeaturesByPath,
  normalizeFeatureKey,
} from "@/features/access-control/access-control.constants";

const AUTH_STORAGE_KEY = "auth";
const TOKEN_STORAGE_KEY = "token";

type UnknownRecord = Record<string, unknown>;

interface AuthFeature {
  id?: string | number;
  name: string;
  featureKey?: string | null;
  featureName?: string | null;
  description?: string | null;
  frontendUrl?: string | null;
  icon?: string | null;
  menuName?: string | null;
  category?: string | null;
  createdBy?: string | null;
  createdDate?: string | null;
  lastUpdatedBy?: string | null;
  lastUpdatedDate?: string | null;
  applicationRoles?: unknown[];
  action: "create" | "read" | "update" | "delete" | "other";
  sidebarLabel: string;
}

interface SidebarMenuItem {
  key: string;
  label: string;
  href?: string;
  icon?: string;
  feature: AuthFeature;
}

interface SidebarMenuGroup {
  key: string;
  label: string;
  items: SidebarMenuItem[];
}

export interface AuthUser {
  username?: string;
  fullname?: string;
  fullName?: string;
  email?: string;
  role?: string;
  loginMethod?: string;
  userConfig?: unknown;
  features: AuthFeature[];
  featureKeys: string[];
  featureGroups: SidebarMenuGroup[];
  [key: string]: unknown;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  user?: AuthUser;
}

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const getRecord = (value: UnknownRecord, key: string): UnknownRecord | undefined => {
  const nestedValue = value[key];
  return isRecord(nestedValue) ? nestedValue : undefined;
};

const getString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim().length > 0 ? value : undefined;

const featureArrayKeys = new Set(["features", "permissions", "authorities", "featureKeys"]);

const collectFeatureValues = (value: unknown, depth = 0): unknown[] => {
  if (depth > 4 || !isRecord(value)) {
    return [];
  }

  return Object.entries(value).flatMap(([key, nestedValue]) => {
    if (featureArrayKeys.has(key) && Array.isArray(nestedValue)) {
      return nestedValue;
    }

    if (isRecord(nestedValue)) {
      return collectFeatureValues(nestedValue, depth + 1);
    }

    return [];
  });
};

const getRawFeatureKeys = (value: unknown): string[] => {
  if (typeof value === "string") {
    return [normalizeFeatureKey(value)].filter(Boolean);
  }

  if (!isRecord(value)) {
    return [];
  }

  return [
    getString(value.featureKey),
    getString(value.feature_key),
    getString(value.key),
    getString(value.name),
  ]
    .map(normalizeFeatureKey)
    .filter(Boolean);
};

export const toSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const getSidebarLabelFromName = (featureName: string) =>
  featureName.replace(/_/g, " ").replace(/^(create|read|update|delete)\s+/i, "").trim();

const isSidebarCandidate = (feature: AuthFeature) =>
  Boolean(feature.menuName?.trim() || feature.frontendUrl?.trim()) || feature.action === "read";

const getSidebarHref = (value?: string | null) => {
  const href = value?.trim();

  if (!href) {
    return undefined;
  }

  if (/^https?:\/\//i.test(href) || href.startsWith("/")) {
    return href;
  }

  return `/${href.replace(/^\/+/, "")}`;
};

const getFeatureScore = (feature: AuthFeature) =>
  (feature.action === "read" ? 100 : 0) +
  (feature.menuName?.trim() ? 10 : 0) +
  (feature.frontendUrl?.trim() ? 5 : 0);

const normalizeFeature = (value: unknown): AuthFeature | null => {
  const toLocalAuthFeature = (feature: {
    id?: string | number;
    name: string;
    featureKey?: string | null;
    featureName?: string | null;
    description?: string | null;
  }): AuthFeature | null => {
    const localFeature = findLocalProjectFeature(feature);

    if (!localFeature) {
      return null;
    }

    return {
      id: feature.id ?? localFeature.id,
      name: localFeature.featureName,
      featureKey: localFeature.featureKey,
      featureName: localFeature.featureName,
      description: feature.description ?? localFeature.description,
      frontendUrl: localFeature.frontendUrl,
      menuName: localFeature.category,
      category: localFeature.category,
      action: localFeature.action.toLowerCase() as AuthFeature["action"],
      sidebarLabel: localFeature.category,
      applicationRoles: [],
    };
  };

  if (typeof value === "string") {
    return toLocalAuthFeature({
      name: value,
      featureKey: value,
      featureName: getSidebarLabelFromName(value) || value,
    });
  }

  if (!isRecord(value)) {
    return null;
  }

  const featureKey = getString(value.featureKey) ?? getString(value.feature_key);
  const featureName =
    getString(value.featureName) ?? getString(value.feature_name) ?? getString(value.menuName);
  const name = getString(value.name) ?? featureName ?? featureKey;

  if (!name) {
    return null;
  }

  return toLocalAuthFeature({
    id: typeof value.id === "string" || typeof value.id === "number" ? value.id : undefined,
    name,
    featureKey,
    featureName,
    description: value.description === null ? null : getString(value.description),
  });
};

export const groupFeaturesForSidebar = (features: AuthFeature[]): SidebarMenuGroup[] => {
  const groups = new Map<string, SidebarMenuGroup>();

  const sidebarFeatures = features
    .filter(isSidebarCandidate)
    .sort((left, right) => getFeatureScore(right) - getFeatureScore(left));

  sidebarFeatures.forEach((feature) => {
    const groupLabel = feature.category?.trim() || "General";
    const groupKey = toSlug(groupLabel) || "general";
    const itemLabel = feature.sidebarLabel;
    const itemKey = toSlug(itemLabel) || String(feature.id) || "item";

    const existingGroup = groups.get(groupKey) ?? {
      key: groupKey,
      label: groupLabel,
      items: [],
    };

    if (!groups.has(groupKey)) {
      groups.set(groupKey, existingGroup);
    }

    if (existingGroup.items.some((item) => item.key === itemKey)) {
      return;
    }

    existingGroup.items.push({
      key: itemKey,
      label: itemLabel,
      href: getSidebarHref(feature.frontendUrl),
      icon: feature.icon?.trim() || undefined,
      feature,
    });
  });

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      items: group.items.sort((left, right) => left.label.localeCompare(right.label)),
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
};

export const normalizeAuthUser = (candidate: UnknownRecord): AuthUser => {
  const rawFeatures = collectFeatureValues(candidate);
  const features = rawFeatures.length
    ? rawFeatures
        .map(normalizeFeature)
        .filter((feature): feature is AuthFeature => feature !== null)
    : [];
  const featureKeys = Array.from(
    new Set([
      ...rawFeatures.flatMap(getRawFeatureKeys),
      ...features.map((feature) => normalizeFeatureKey(feature.featureKey)),
    ])
  ).filter(Boolean);

  return {
    ...candidate,
    username: getString(candidate.username),
    fullname: getString(candidate.fullname) ?? getString(candidate.fullName),
    fullName: getString(candidate.fullName) ?? getString(candidate.fullname),
    email: getString(candidate.email),
    role: getString(candidate.role),
    loginMethod: getString(candidate.loginMethod),
    userConfig: candidate.userConfig,
    features,
    featureKeys,
    featureGroups: groupFeaturesForSidebar(features),
  };
};

export const getStoredAuth = (): AuthSession | null => {
  const authString = localStorage.getItem(AUTH_STORAGE_KEY);

  if (authString) {
    try {
      const parsedAuth = JSON.parse(authString);

      if (isRecord(parsedAuth)) {
        const token = getString(parsedAuth.token);
        if (token) {
          return {
            token,
            refreshToken: getString(parsedAuth.refreshToken),
            user: isRecord(parsedAuth.user) ? normalizeAuthUser(parsedAuth.user) : undefined,
          };
        }
      }
    } catch {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }

  const legacyToken = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (!legacyToken) {
    return null;
  }

  return { token: legacyToken };
};

export const getStoredUser = (): AuthUser | null => getStoredAuth()?.user ?? null;

export const getSidebarMenuGroups = (): SidebarMenuGroup[] => getStoredUser()?.featureGroups ?? [];

export const getAuthToken = (): string | null => getStoredAuth()?.token ?? null;

export const isAccessControlSuperuser = (user?: AuthUser | null) =>
  Boolean(user?.username && ACCESS_CONTROL_SUPERUSER_USERNAMES.includes(user.username));

export const hasFeature = (featureKey: string, user: AuthUser | null = getStoredUser()) => {
  if (isAccessControlSuperuser(user)) {
    return true;
  }

  const normalizedFeatureKey = normalizeFeatureKey(featureKey);

  return Boolean(
    user?.featureKeys.includes(normalizedFeatureKey) ||
      user?.features.some((feature) => normalizeFeatureKey(feature.featureKey) === normalizedFeatureKey)
  );
};

export const canAccessPath = (path: string, user: AuthUser | null = getStoredUser()) => {
  if (isAccessControlSuperuser(user)) {
    return true;
  }

  const localFeatures = getLocalReadFeaturesByPath(path);

  if (!localFeatures.length) {
    return false;
  }

  const canAccessWithUser = (candidate?: AuthUser | null) =>
    localFeatures.some((localFeature) =>
      candidate?.featureKeys.includes(localFeature.featureKey) ||
      candidate?.features.some((feature) => normalizeFeatureKey(feature.featureKey) === localFeature.featureKey)
    );

  if (canAccessWithUser(user)) {
    return true;
  }

  const storedUser = user ? getStoredUser() : null;

  return canAccessWithUser(storedUser);
};

export const setStoredAuth = (session: AuthSession) => {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
};

export const clearStoredAuth = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

export const normalizeAuthSession = (payload: unknown): AuthSession | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const candidates = [
    payload,
    getRecord(payload, "data"),
    getRecord(payload, "result"),
    getRecord(payload, "auth"),
    getRecord(payload, "session"),
    getRecord(getRecord(payload, "data") ?? {}, "data"),
    getRecord(getRecord(payload, "data") ?? {}, "auth"),
  ].filter(Boolean) as UnknownRecord[];

  for (const candidate of candidates) {
    const token =
      getString(candidate.token) ??
      getString(candidate.accessToken) ??
      getString(candidate.access_token) ??
      getString(candidate.jwt);

    if (!token) {
      continue;
    }

    const explicitUser =
      getRecord(candidate, "user") ??
      getRecord(candidate, "profile") ??
      getRecord(candidate, "account");

    const userSource =
      explicitUser ||
      (candidate.username ||
      candidate.role ||
      candidate.loginMethod ||
      candidate.features ||
      "userConfig" in candidate
        ? candidate
        : undefined);

    return {
      token,
      refreshToken: getString(candidate.refreshToken) ?? getString(candidate.refresh_token),
      user: userSource ? normalizeAuthUser(userSource) : undefined,
    };
  }

  return null;
};
