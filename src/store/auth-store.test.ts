import { beforeEach, describe, expect, it } from "vitest";

import { normalizeAuthUser } from "@/lib/auth";
import { useAuthStore } from "./auth-store";

const user = normalizeAuthUser({ username: "alice", role: "ADMIN", features: ["READ_ROLE"] });

beforeEach(() => {
  useAuthStore.getState().logout();
});

describe("auth store", () => {
  it("tracks login state and the authenticated user", () => {
    useAuthStore.getState().login(user);

    expect(useAuthStore.getState()).toMatchObject({
      user,
      isAuthenticated: true,
      isLoading: false,
    });
    expect(useAuthStore.getState().hasPermission("ADMIN")).toBe(true);
    expect(useAuthStore.getState().hasPermission("USER")).toBe(false);
  });

  it("tracks loading and clears the session on logout", () => {
    useAuthStore.getState().setLoading(true);
    expect(useAuthStore.getState().isLoading).toBe(true);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
    expect(useAuthStore.getState().hasPermission("ADMIN")).toBe(false);
  });
});
