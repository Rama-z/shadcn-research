import { AccessControlFailure } from "../../application/access-control.failure";
import type { Page } from "../../domain/page";
import type { FeatureGrant, FeatureGroup } from "../../domain/feature";
import type { OwnProfile } from "../../domain/own-profile";
import type { Role } from "../../domain/role";
import type { UserAccount } from "../../domain/user-account";

import {
  featureGrantResponseSchema,
  featureGroupResponseSchema,
  ownProfileResponseSchema,
  rolePageResponseSchema,
  userAccountPageResponseSchema,
} from "../api/access-control.dto";

const defined = <T>(value: T | null | undefined): T | undefined => value ?? undefined;

export function toRolePage(value: unknown): Page<Role> {
  const result = rolePageResponseSchema.safeParse(value);
  if (!result.success) {
    throw new AccessControlFailure("contract", "Role list response is malformed.", {
      cause: result.error,
    });
  }

  return {
    items: result.data.data.content.map((role) => ({
      id: role.id,
      name: role.name,
      description: defined(role.description),
      assignedUsers: role.assignedUsers ?? 0,
      featureCount: role.featureCount ?? 0,
      active: role.status ?? role.isActive ?? false,
      createdAt: defined(role.createdDate),
      lastModifiedAt: defined(role.lastModifiedDate),
    })),
    totalPages: result.data.data.totalPages,
    totalItems: result.data.data.totalElements,
  };
}

export function toFeatureGroups(value: unknown): readonly FeatureGroup[] {
  const result = featureGroupResponseSchema.safeParse(value);
  if (!result.success) {
    throw new AccessControlFailure("contract", "Feature Catalog response is malformed.", {
      cause: result.error,
    });
  }

  return result.data.data.map((group) => ({
    category: group.category,
    features: group.features.map((feature) => ({
      id: feature.id,
      key: defined(feature.featureKey ?? feature.feature_key),
      name: feature.featureName,
      description: defined(feature.description),
      category: feature.category ?? group.category,
    })),
  }));
}

export function toFeatureGrants(value: unknown): readonly FeatureGrant[] {
  const result = featureGrantResponseSchema.safeParse(value);
  if (!result.success) {
    throw new AccessControlFailure("contract", "Role Feature Grant response is malformed.", {
      cause: result.error,
    });
  }

  return result.data.data.flatMap((group) =>
    Object.values(group).flatMap((grants) =>
      grants.map((grant) => ({
        featureId: Number(grant.featureId),
        featureName: grant.featureName,
        granted: grant.isGranted,
      }))
    )
  );
}

export function toUserAccountPage(value: unknown): Page<UserAccount> {
  const result = userAccountPageResponseSchema.safeParse(value);
  if (!result.success) {
    throw new AccessControlFailure("contract", "User Account list response is malformed.", {
      cause: result.error,
    });
  }

  return {
    items: result.data.data.content.map((user) => ({
      id: user.id,
      fullName: defined(user.fullName),
      username: user.username,
      email: defined(user.email),
      organization: defined(user.organization),
      department: defined(user.department),
      position: defined(user.position),
      roleName: defined(user.role),
      phone: defined(user.phone),
      lastLoggedInAt: defined(user.lastLoggedIn),
      status: defined(user.status),
      loginMethod: defined(user.loginMethod),
      enabled: defined(user.enabled),
      pictureUrl: defined(user.pictUrl),
    })),
    totalPages: result.data.data.totalPages,
    totalItems: result.data.data.totalElements,
  };
}

export function toOwnProfile(value: unknown): OwnProfile {
  const result = ownProfileResponseSchema.safeParse(value);
  if (!result.success) {
    throw new AccessControlFailure("contract", "Own Profile response is malformed.", {
      cause: result.error,
    });
  }

  const profile = result.data.data;
  return {
    id: profile.id,
    username: profile.username,
    fullName: defined(profile.fullName),
    email: defined(profile.email),
    phone: defined(profile.phone),
    organization: defined(profile.organization),
    department: defined(profile.department),
    position: defined(profile.position),
    pictureUrl: defined(profile.pictUrl),
    roleName: defined(profile.role),
    loginMethod: defined(profile.loginMethod),
  };
}
