/** Mendefinisikan dan memvalidasi bentuk DTO yang diterima dari endpoint autentikasi. */
import { z } from "zod";

const nonEmptyString = z.string().trim().min(1);

export const authFeatureDtoSchema = z.union([
  nonEmptyString,
  z.object({
    featureKey: nonEmptyString.optional(),
    feature_key: nonEmptyString.optional(),
    key: nonEmptyString.optional(),
    name: nonEmptyString.optional(),
  }),
]);

export const authPrincipalDtoSchema = z.object({
  username: nonEmptyString,
  fullname: nonEmptyString.optional(),
  fullName: nonEmptyString.optional(),
  email: nonEmptyString.optional(),
  role: nonEmptyString.optional(),
  loginMethod: nonEmptyString.optional(),
  userConfig: z.unknown().optional(),
  id: z.unknown().optional(),
  organization: z.unknown().optional(),
  department: z.unknown().optional(),
  position: z.unknown().optional(),
  phone: z.unknown().optional(),
  status: z.unknown().optional(),
  pictUrl: z.unknown().optional(),
  features: z.array(authFeatureDtoSchema).default([]),
  featureKeys: z.array(nonEmptyString).optional(),
});

export const loginSessionDtoSchema = authPrincipalDtoSchema.extend({
  accessToken: nonEmptyString.optional(),
  access_token: nonEmptyString.optional(),
  token: nonEmptyString.optional(),
  jwt: nonEmptyString.optional(),
  refreshToken: nonEmptyString.optional(),
  refresh_token: nonEmptyString.optional(),
});

export type AuthPrincipalDto = z.infer<typeof authPrincipalDtoSchema>;
