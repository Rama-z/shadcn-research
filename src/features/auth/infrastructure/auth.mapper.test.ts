import { describe, expect, it } from "vitest";

import { AuthContractError } from "./auth-contract.error";
import { toAuthenticatedSession } from "./auth.mapper";

describe("Auth contract mapping", () => {
  it("maps a validated login envelope into credential and principal", () => {
    expect(
      toAuthenticatedSession({
        data: {
          accessToken: "access-token",
          refreshToken: "refresh-token",
          username: "alice",
          fullname: "Alice Operator",
          role: "Operator",
          features: ["READ_ACTIVITY", { featureKey: "READ_PROFILE" }],
          ignoredBackendField: "discard me",
        },
      })
    ).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      principal: {
        username: "alice",
        fullname: "Alice Operator",
        fullName: "Alice Operator",
        role: "Operator",
        featureKeys: ["READ_ACTIVITY", "READ_PROFILE"],
      },
    });
  });

  it.each([
    { data: { username: "alice", features: [] } },
    { data: { accessToken: "access", features: [] } },
  ])("rejects login data without required credential and principal", (response) => {
    expect(() => toAuthenticatedSession(response)).toThrowError(AuthContractError);
  });
});
