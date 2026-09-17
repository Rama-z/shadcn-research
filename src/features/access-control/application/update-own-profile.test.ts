import { describe, expect, it, vi } from "vitest";

import { updateOwnProfile } from "./update-own-profile";

describe("updateOwnProfile", () => {
  it("syncs only personal fields from the remote response", async () => {
    const remoteProfile = {
      id: "attacker-controlled-id",
      username: "other-user",
      fullName: "Alice Updated",
      email: "alice@example.com",
      roleName: "SUPER_ADMIN",
      loginMethod: "LOCAL" as const,
      pictureUrl: "/alice.png",
    };
    const gateway = {
      getOwnProfile: vi.fn(),
      updateOwnProfile: vi.fn().mockResolvedValue(remoteProfile),
    };
    const syncPersonalProfile = vi.fn();

    await expect(
      updateOwnProfile(gateway, { syncPersonalProfile }, { fullName: "Alice Updated" })
    ).resolves.toEqual(remoteProfile);

    expect(syncPersonalProfile).toHaveBeenCalledWith({
      fullName: "Alice Updated",
      email: "alice@example.com",
      phone: undefined,
      organization: undefined,
      department: undefined,
      position: undefined,
      pictureUrl: "/alice.png",
    });
    expect(syncPersonalProfile).not.toHaveBeenCalledWith(
      expect.objectContaining({ id: expect.anything(), roleName: expect.anything() })
    );
  });
});
