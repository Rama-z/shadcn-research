/** Menyediakan helper bagi layer presentation untuk memeriksa akses principal ke suatu path. */
import { evaluateRouteAccess, type ProtectedRoutePolicy } from "../domain/access-policy";
import type { AuthPrincipal } from "../domain/auth-principal";

export function canPrincipalAccessPath(
  pathname: string,
  principal: AuthPrincipal | null,
  policies: readonly ProtectedRoutePolicy[]
): boolean {
  return evaluateRouteAccess({ pathname, principal, policies }).allowed;
}
