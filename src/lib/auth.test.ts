import { beforeEach, describe, expect, it } from "vitest";

import {
  canAccessPath,
  clearStoredAuth,
  getAuthToken,
  getSidebarMenuGroups,
  getStoredAuth,
  getStoredUser,
  groupFeaturesForSidebar,
  hasFeature,
  isAccessControlSuperuser,
  normalizeAuthSession,
  normalizeAuthUser,
  setStoredAuth,
  toSlug,
  type AuthSession,
} from "./auth";

const createUser = (features: unknown[], overrides: Record<string, unknown> = {}) =>
  normalizeAuthUser({
    username: "alice",
    fullname: "Alice",
    role: "USER",
    features,
    ...overrides,
  });

beforeEach(() => {
  localStorage.clear();
});

describe("auth normalization and access helpers", () => {
  it("normalizes slugs and users from the backend feature payload", () => {
    expect(toSlug("  CDC Connector / Source ")).toBe("cdc-connector-source");

    const user = createUser([
      "READ_ROLE",
      { featureKey: "READ_CDC_CONNECTOR", description: "from API" },
      { featureKey: "UNKNOWN_FEATURE" },
    ]);

    expect(user).toMatchObject({
      username: "alice",
      fullname: "Alice",
      fullName: "Alice",
      role: "USER",
      featureKeys: ["READ_ROLE", "READ_CDC_CONNECTOR", "UNKNOWN_FEATURE"],
    });
    expect(user.features.map((feature) => feature.featureKey)).toEqual([
      "READ_ROLE",
      "READ_CDC_CONNECTOR",
    ]);
    expect(user.featureGroups.map((group) => group.label)).toEqual(["CDC", "Role Management"]);
    expect(user.featureGroups[0]?.items[0]).toMatchObject({
      label: "CDC",
      href: "/cdc-connector",
    });
  });

  it("collects nested permissions and handles missing or malformed users", () => {
    const user = normalizeAuthUser({
      username: "nested-user",
      userConfig: {
        permissions: ["READ_USER", { feature_key: "READ_CDC_GUIDELINE" }],
      },
    });

    expect(user.featureKeys).toEqual(["READ_USER", "READ_CDC_GUIDELINE"]);
    expect(user.features.map((feature) => feature.featureKey)).toEqual([
      "READ_USER",
      "READ_CDC_GUIDELINE",
    ]);
    expect(normalizeAuthUser({}).features).toEqual([]);
    expect(normalizeAuthSession(null)).toBeNull();
    expect(normalizeAuthSession("invalid payload")).toBeNull();
    expect(normalizeAuthSession({ user: { username: "missing-token" } })).toBeNull();
  });

  it("groups sidebar features, removes duplicates, and normalizes hrefs", () => {
    const features = normalizeAuthUser({
      features: ["READ_ROLE", "READ_CDC_CONNECTOR", "READ_CDC_SOURCE"],
    }).features;
    const groups = groupFeaturesForSidebar(features);

    expect(groups).toHaveLength(2);
    expect(groups.find((group) => group.key === "cdc")?.items).toHaveLength(1);
    expect(groups.find((group) => group.key === "role-management")?.items[0]?.href).toBe("/roles");
  });

  it("reads and clears stored authentication, including the legacy token fallback", () => {
    const session: AuthSession = {
      token: "access-token",
      refreshToken: "refresh-token",
      user: createUser(["READ_ROLE"]),
    };
    setStoredAuth(session);

    expect(getAuthToken()).toBe("access-token");
    expect(getStoredAuth()).toMatchObject({ token: "access-token", refreshToken: "refresh-token" });
    expect(getStoredUser()?.username).toBe("alice");
    expect(getSidebarMenuGroups()).toHaveLength(1);

    clearStoredAuth();
    expect(getStoredAuth()).toBeNull();

    localStorage.setItem("token", "legacy-token");
    expect(getStoredAuth()).toEqual({ token: "legacy-token" });

    localStorage.setItem("auth", "not-json");
    expect(getStoredAuth()).toEqual({ token: "legacy-token" });
    expect(localStorage.getItem("auth")).toBeNull();
  });

  it("recognizes superusers and feature permissions", () => {
    const regularUser = createUser(["READ_CDC_CONNECTOR"]);
    const superuser = createUser([], { role: "Key User" });

    expect(isAccessControlSuperuser(superuser)).toBe(true);
    expect(isAccessControlSuperuser(regularUser)).toBe(false);
    expect(isAccessControlSuperuser(null)).toBe(false);
    expect(hasFeature("read-cdc-connector", regularUser)).toBe(true);
    expect(hasFeature("READ_ROLE", regularUser)).toBe(false);
    expect(hasFeature("anything", superuser)).toBe(true);
    expect(hasFeature("anything", null)).toBe(false);
  });

  it("checks route permissions and falls back to the stored user when needed", () => {
    const routeUser = createUser(["READ_CDC_SOURCE"]);
    const storedUser = createUser(["READ_CDC_CONNECTOR"]);
    setStoredAuth({ token: "token", user: storedUser });

    expect(canAccessPath("/cdc-connector/source/orders", routeUser)).toBe(true);
    expect(canAccessPath("/cdc-connector", routeUser)).toBe(true);
    expect(canAccessPath("/unknown-page", routeUser)).toBe(false);
    expect(canAccessPath("/cdc-connector", createUser([]))).toBe(true);
    expect(canAccessPath("/cdc-connector", createUser([], { role: "Key User" }))).toBe(true);
    expect(canAccessPath("/cdc-connector")).toBe(true);
    expect(canAccessPath("/cdc-connector", null)).toBe(false);
  });

  it("normalizes common login response shapes into a session", () => {
    expect(normalizeAuthSession({ token: "direct", refreshToken: "refresh" })).toEqual({
      token: "direct",
      refreshToken: "refresh",
      user: undefined,
    });

    const nested = normalizeAuthSession({
      data: {
        data: {
          access_token: "nested-token",
          refresh_token: "nested-refresh",
          username: "nested-user",
          features: ["READ_ROLE"],
        },
      },
    });
    expect(nested).toMatchObject({ token: "nested-token", refreshToken: "nested-refresh" });
    expect(nested?.user).toMatchObject({ username: "nested-user", featureKeys: ["READ_ROLE"] });
  });
});
