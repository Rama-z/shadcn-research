import { describe, expect, it } from "vitest";

import { findRouteEntry, navigableRoutes, routeCatalog, routePolicies } from "./route-catalog";

describe("route catalog", () => {
  it("derives policies and visible navigation from the same metadata", () => {
    expect(routePolicies).toHaveLength(routeCatalog.length);
    expect(navigableRoutes.every((route) => route.navigation)).toBe(true);
    expect(findRouteEntry("/users")).toMatchObject({
      breadcrumb: ["User Management", "Users"],
      requiredAnyOf: ["READ_USER"],
    });
  });

  it("retains /permissions only as a hidden READ_ROLE compatibility route", () => {
    expect(findRouteEntry("/permissions")).toMatchObject({
      requiredAnyOf: ["READ_ROLE"],
    });
    expect(navigableRoutes.some((route) => route.path === "/permissions")).toBe(false);
  });
});
