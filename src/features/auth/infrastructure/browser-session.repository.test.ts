import { beforeEach, describe, expect, it } from "vitest";

import { createBrowserSessionRepository } from "./browser-session.repository";

describe("Browser session repository", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips one canonical session record without a duplicate token key", () => {
    const repository = createBrowserSessionRepository(localStorage);
    repository.save({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      principal: { username: "alice", role: "Operator", featureKeys: ["READ_ACTIVITY"] },
    });

    expect(repository.load()).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      principal: { username: "alice", role: "Operator", featureKeys: ["READ_ACTIVITY"] },
    });
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("migrates a usable legacy token once and removes the legacy key", () => {
    localStorage.setItem("token", "legacy-token");
    const repository = createBrowserSessionRepository(localStorage);

    expect(repository.load()).toEqual({ accessToken: "legacy-token" });
    expect(localStorage.getItem("token")).toBeNull();
    expect(JSON.parse(localStorage.getItem("auth") ?? "null")).toEqual({
      accessToken: "legacy-token",
    });
  });

  it("migrates the existing auth record into the canonical shape", () => {
    localStorage.setItem(
      "auth",
      JSON.stringify({
        token: "old-access",
        refreshToken: "old-refresh",
        user: {
          username: "alice",
          fullname: "Alice",
          role: "Operator",
          featureKeys: ["READ_ACTIVITY"],
          features: [],
          featureGroups: [],
        },
      })
    );
    const repository = createBrowserSessionRepository(localStorage);

    expect(repository.load()).toEqual({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      principal: {
        username: "alice",
        fullname: "Alice",
        fullName: "Alice",
        role: "Operator",
        featureKeys: ["READ_ACTIVITY"],
      },
    });
    expect(JSON.parse(localStorage.getItem("auth") ?? "null")).toEqual({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      principal: {
        username: "alice",
        fullname: "Alice",
        fullName: "Alice",
        role: "Operator",
        featureKeys: ["READ_ACTIVITY"],
      },
    });
  });

  it.each(["not-json", "null", "{}", '{"accessToken":""}'])(
    "clears malformed canonical storage: %s",
    (stored) => {
      localStorage.setItem("auth", stored);
      const repository = createBrowserSessionRepository(localStorage);

      expect(repository.load()).toBeNull();
      expect(localStorage.getItem("auth")).toBeNull();
    }
  );
});
