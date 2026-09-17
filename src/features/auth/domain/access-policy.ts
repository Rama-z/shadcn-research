/** Memuat aturan domain untuk mengevaluasi hak akses principal terhadap fitur dan route yang dilindungi. */
import type { AuthPrincipal } from "./auth-principal";

export interface ProtectedRoutePolicy {
  readonly path: string;
  readonly requiredAnyOf: readonly string[];
  readonly includeChildren?: boolean;
}

export type AccessDecision =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly reason: "anonymous" | "unconfigured-route" | "missing-feature";
      readonly requiredAnyOf: readonly string[];
    };

const normalizeFeatureKey = (value: string) =>
  value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export function isSuperuser(principal: AuthPrincipal | null): boolean {
  return principal?.role === "Key User";
}

export function hasFeature(principal: AuthPrincipal | null, featureKey: string): boolean {
  if (isSuperuser(principal)) return true;

  const expected = normalizeFeatureKey(featureKey);
  return Boolean(principal?.featureKeys.some((key) => normalizeFeatureKey(key) === expected));
}

export function evaluateRouteAccess({
  pathname,
  principal,
  policies,
}: {
  pathname: string;
  principal: AuthPrincipal | null;
  policies: readonly ProtectedRoutePolicy[];
}): AccessDecision {
  if (!principal) {
    return { allowed: false, reason: "anonymous", requiredAnyOf: [] };
  }
  if (isSuperuser(principal)) return { allowed: true };

  const matchingPolicies = policies.filter(
    (policy) =>
      pathname === policy.path ||
      (policy.includeChildren && policy.path !== "/" && pathname.startsWith(`${policy.path}/`))
  );
  if (matchingPolicies.length === 0) {
    return { allowed: false, reason: "unconfigured-route", requiredAnyOf: [] };
  }

  const requiredAnyOf = [...new Set(matchingPolicies.flatMap((policy) => policy.requiredAnyOf))];
  if (requiredAnyOf.some((featureKey) => hasFeature(principal, featureKey))) {
    return { allowed: true };
  }

  return { allowed: false, reason: "missing-feature", requiredAnyOf };
}
