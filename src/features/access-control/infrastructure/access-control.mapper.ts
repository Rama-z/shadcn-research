import { z } from "zod";

import { AccessControlFailure } from "../application/access-control.failure";
import type { Page } from "../application/page";
import type { FeatureGrant, FeatureGroup } from "../domain/feature";
import type { OwnProfile } from "../domain/own-profile";
import type { Role } from "../domain/role";
import type { UserAccount } from "../domain/user-account";

const optionalText = z.string().nullish();
const roleDtoSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  description: optionalText,
  assignedUsers: z.number().int().nonnegative().nullish(),
  featureCount: z.number().int().nonnegative().nullish(),
  status: z.boolean().nullish(),
  isActive: z.boolean().nullish(),
  createdDate: optionalText,
  lastModifiedDate: optionalText,
});
const rolePageResponseSchema = z.object({
  data: z.object({
    content: z.array(roleDtoSchema),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});
const featureDtoSchema = z.object({
  id: z.number().int(),
  featureKey: optionalText,
  feature_key: optionalText,
  featureName: z.string().min(1),
  description: optionalText,
  category: optionalText,
});
const featureGroupResponseSchema = z.object({
  data: z.array(
    z.object({
      category: z.string().min(1),
      features: z.array(featureDtoSchema),
    })
  ),
});
const featureGrantResponseSchema = z.object({
  data: z.array(
    z.record(
      z.string(),
      z.array(
        z.object({
          featureId: z.string().regex(/^\d+$/),
          featureName: z.string().min(1),
          isGranted: z.boolean(),
        })
      )
    )
  ),
});
const userAccountDtoSchema = z.object({
  id: z.string().min(1),
  fullName: optionalText,
  username: z.string().min(1),
  email: optionalText,
  organization: optionalText,
  department: optionalText,
  position: optionalText,
  role: optionalText,
  phone: optionalText,
  lastLoggedIn: optionalText,
  status: optionalText,
  loginMethod: z.enum(["LDAP", "LOCAL"]).nullish(),
  enabled: z.boolean().nullish(),
  pictUrl: optionalText,
});
const userAccountPageResponseSchema = z.object({
  data: z.object({
    content: z.array(userAccountDtoSchema),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});
const ownProfileResponseSchema = z.object({
  data: z.object({
    id: z.string().min(1),
    username: z.string().min(1),
    fullName: optionalText,
    email: optionalText,
    phone: optionalText,
    organization: optionalText,
    department: optionalText,
    position: optionalText,
    pictUrl: optionalText,
    role: optionalText,
    loginMethod: z.enum(["LDAP", "LOCAL"]).nullish(),
  }),
});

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
