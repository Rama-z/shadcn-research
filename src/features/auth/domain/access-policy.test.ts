import { describe, expect, it } from "vitest";

import type { AuthPrincipal } from "./auth-principal";
import { evaluateRouteAccess, hasFeature } from "./access-policy";

const protectedRoutePolicies = [
  { path: "/activity-log", requiredAnyOf: ["READ_ACTIVITY"] },
  { path: "/permissions", requiredAnyOf: ["READ_ROLE"] },
  { path: "/cdc-connector", requiredAnyOf: ["READ_CDC_CONNECTOR"], includeChildren: true },
];

const principal = (featureKeys: string[], role?: string): AuthPrincipal => ({
  username: "alice",
  role,
  featureKeys,
});

describe("Auth access policy", () => {
  it("evaluates only the explicit principal and never falls back to stored identity", () => {
    expect(hasFeature(principal([]), "READ_ACTIVITY")).toBe(false);
    expect(
      evaluateRouteAccess({
        pathname: "/activity-log",
        principal: principal([]),
        policies: protectedRoutePolicies,
      })
    ).toEqual({
      allowed: false,
      reason: "missing-feature",
      requiredAnyOf: ["READ_ACTIVITY"],
    });
  });

  it("preserves superuser and legacy parent-prefix route behavior", () => {
    expect(
      evaluateRouteAccess({
        pathname: "/permissions",
        principal: principal([], "Key User"),
        policies: protectedRoutePolicies,
      }).allowed
    ).toBe(true);
    expect(
      evaluateRouteAccess({
        pathname: "/cdc-connector/source",
        principal: principal(["READ_CDC_CONNECTOR"]),
        policies: protectedRoutePolicies,
      }).allowed
    ).toBe(true);
  });

  it("denies anonymous and unconfigured protected paths", () => {
    expect(
      evaluateRouteAccess({
        pathname: "/activity-log",
        principal: null,
        policies: protectedRoutePolicies,
      })
    ).toMatchObject({ allowed: false, reason: "anonymous" });
    expect(
      evaluateRouteAccess({
        pathname: "/not-configured",
        principal: principal(["READ_ACTIVITY"]),
        policies: protectedRoutePolicies,
      })
    ).toMatchObject({ allowed: false, reason: "unconfigured-route" });
  });
});
