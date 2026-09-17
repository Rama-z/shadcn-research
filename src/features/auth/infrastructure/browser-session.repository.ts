/** Menyimpan, membaca, membersihkan, dan memigrasikan sesi autentikasi pada browser storage. */
import { z } from "zod";

import type { SessionRepository, StoredAuthSession } from "../application/session.repository";

const AUTH_KEY = "auth";
const LEGACY_TOKEN_KEY = "token";

const nonEmptyString = z.string().trim().min(1);
const principalSchema = z.object({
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
  featureKeys: z.array(nonEmptyString),
});
const storedSessionSchema = z.object({
  accessToken: nonEmptyString,
  refreshToken: nonEmptyString.optional(),
  principal: principalSchema.optional(),
});
const legacySessionSchema = z.object({
  token: nonEmptyString,
  refreshToken: nonEmptyString.optional(),
  user: z
    .object({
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
      featureKeys: z.array(nonEmptyString).default([]),
    })
    .optional(),
});

export function createBrowserSessionRepository(storage: Storage): SessionRepository {
  const save = (session: StoredAuthSession) => {
    storage.setItem(AUTH_KEY, JSON.stringify(session));
    storage.removeItem(LEGACY_TOKEN_KEY);
  };

  return {
    load() {
      const canonical = storage.getItem(AUTH_KEY);
      if (canonical) {
        try {
          const parsed: unknown = JSON.parse(canonical);
          const result = storedSessionSchema.safeParse(parsed);
          if (result.success) return result.data;

          const legacy = legacySessionSchema.safeParse(parsed);
          if (legacy.success) {
            const { token, refreshToken, user } = legacy.data;
            const migrated: StoredAuthSession = {
              accessToken: token,
              ...(refreshToken ? { refreshToken } : {}),
              ...(user
                ? {
                    principal: {
                      ...user,
                      ...(user.fullname && !user.fullName ? { fullName: user.fullname } : {}),
                    },
                  }
                : {}),
            };
            save(migrated);
            return migrated;
          }
        } catch {
          // Invalid browser data is cleared below.
        }
        storage.removeItem(AUTH_KEY);
      }

      const legacyToken = storage.getItem(LEGACY_TOKEN_KEY)?.trim();
      if (!legacyToken) {
        storage.removeItem(LEGACY_TOKEN_KEY);
        return null;
      }

      const migrated = { accessToken: legacyToken };
      save(migrated);
      return migrated;
    },
    save,
    clear() {
      storage.removeItem(AUTH_KEY);
      storage.removeItem(LEGACY_TOKEN_KEY);
    },
  };
}
