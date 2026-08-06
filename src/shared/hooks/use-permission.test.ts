import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { normalizeAuthUser } from "@/lib/auth";
import { usePermission } from "./use-permission";

beforeEach(() => {
  localStorage.clear();
});

describe("usePermission", () => {
  it("exposes stored permissions and matches feature names and slugs", () => {
    const user = normalizeAuthUser({
      username: "alice",
      features: ["READ_CDC_CONNECTOR", "CREATE_ROLE"],
    });
    localStorage.setItem(
      "auth",
      JSON.stringify({
        token: "token",
        user: { username: user.username, features: ["READ_CDC_CONNECTOR", "CREATE_ROLE"] },
      })
    );

    const { result } = renderHook(() => usePermission());

    expect(result.current.permissions).toHaveLength(2);
    expect(result.current.can("cdc-connector", "read")).toBe(true);
    expect(result.current.can("role", "create")).toBe(true);
    expect(result.current.can("cdc-connector", "update")).toBe(false);
    expect(result.current.can("", "read")).toBe(false);
  });

  it("returns no permissions without a stored user", () => {
    const { result } = renderHook(() => usePermission());

    expect(result.current.permissions).toEqual([]);
    expect(result.current.can("cdc-connector", "read")).toBe(false);
  });
});
