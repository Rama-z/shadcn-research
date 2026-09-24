import { z } from "zod";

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
export const rolePageResponseSchema = z.object({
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
export const featureGroupResponseSchema = z.object({
  data: z.array(
    z.object({
      category: z.string().min(1),
      features: z.array(featureDtoSchema),
    })
  ),
});
export const featureGrantResponseSchema = z.object({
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
export const userAccountPageResponseSchema = z.object({
  data: z.object({
    content: z.array(userAccountDtoSchema),
    totalPages: z.number().int().nonnegative(),
    totalElements: z.number().int().nonnegative(),
  }),
});
export const ownProfileResponseSchema = z.object({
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
