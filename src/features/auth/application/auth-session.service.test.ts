import { describe, expect, it, vi } from "vitest";

import type { AuthGateway } from "./auth.gateway";
import type { SessionRepository } from "./session.repository";
import { AuthSessionFailure } from "./auth-session.error";
import { createAuthSessionService } from "./auth-session.service";

const alice = { username: "alice", role: "Operator", featureKeys: ["READ_ACTIVITY"] };

function setup() {
  const repository: SessionRepository = {
    load: vi.fn().mockReturnValue({ accessToken: "access", principal: alice }),
    save: vi.fn(),
    clear: vi.fn(),
  };
  const gateway: AuthGateway = {
    login: vi.fn(),
    checkSession: vi.fn().mockResolvedValue(alice),
    logout: vi.fn(),
  };
  const clearUserCache = vi.fn();
  const service = createAuthSessionService({ repository, gateway, clearUserCache });

  return { repository, gateway, clearUserCache, service };
}

describe("Auth session service", () => {
  it("finishes initial restore as anonymous when no stored session exists", async () => {
    const { repository, gateway, service } = setup();
    vi.mocked(repository.load).mockReturnValue(null);

    await expect(service.restoreSession()).resolves.toEqual({ status: "anonymous" });
    expect(gateway.checkSession).not.toHaveBeenCalled();
  });

  it("restores one stored session for concurrent callers", async () => {
    const { gateway, repository, service } = setup();

    const [first, second] = await Promise.all([service.restoreSession(), service.restoreSession()]);

    expect(first).toEqual({ status: "authenticated", principal: alice });
    expect(second).toBe(first);
    expect(gateway.checkSession).toHaveBeenCalledOnce();
    expect(repository.save).toHaveBeenCalledWith({ accessToken: "access", principal: alice });
    expect(service.getState()).toBe(first);
  });

  it("preserves a credential refreshed by the gateway while restoring principal", async () => {
    const { gateway, repository, service } = setup();
    vi.mocked(repository.load)
      .mockReturnValueOnce({ accessToken: "expired", principal: alice })
      .mockReturnValueOnce({ accessToken: "fresh", refreshToken: "fresh-refresh" });

    await service.restoreSession();

    expect(gateway.checkSession).toHaveBeenCalledWith("expired");
    expect(repository.save).toHaveBeenCalledWith({
      accessToken: "fresh",
      refreshToken: "fresh-refresh",
      principal: alice,
    });
  });

  it("installs a validated login session and clears data from the previous identity", async () => {
    const { gateway, repository, clearUserCache, service } = setup();
    vi.mocked(gateway.login).mockResolvedValue({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      principal: alice,
    });

    await expect(service.login({ username: "alice", password: "secret" })).resolves.toBe(alice);

    expect(clearUserCache).toHaveBeenCalledOnce();
    expect(repository.save).toHaveBeenCalledWith({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      principal: alice,
    });
    expect(service.getState()).toEqual({ status: "authenticated", principal: alice });
  });

  it("does not alter storage, cache, or state when login fails", async () => {
    const { gateway, repository, clearUserCache, service } = setup();
    const failure = new Error("invalid credentials");
    vi.mocked(gateway.login).mockRejectedValue(failure);

    await expect(service.login({ username: "alice", password: "wrong" })).rejects.toBe(failure);
    expect(repository.save).not.toHaveBeenCalled();
    expect(clearUserCache).not.toHaveBeenCalled();
    expect(service.getState()).toEqual({ status: "restoring" });
  });

  it("clears local identity and cache even when remote logout fails", async () => {
    const { gateway, repository, clearUserCache, service } = setup();
    await service.restoreSession();
    vi.mocked(gateway.logout).mockRejectedValue(new Error("server unavailable"));

    await expect(service.logout()).resolves.toBeUndefined();

    expect(gateway.logout).toHaveBeenCalledWith(undefined);
    expect(repository.clear).toHaveBeenCalledOnce();
    expect(clearUserCache).toHaveBeenCalledOnce();
    expect(service.getState()).toEqual({ status: "anonymous" });
  });

  it("keeps identity on transient focus failure but clears it on terminal failure", async () => {
    const { gateway, repository, service } = setup();
    await service.restoreSession();
    vi.mocked(gateway.checkSession).mockRejectedValueOnce(
      new AuthSessionFailure("transient", "network unavailable")
    );

    await expect(service.revalidateSession()).resolves.toEqual({
      status: "authenticated",
      principal: alice,
    });
    expect(repository.clear).not.toHaveBeenCalled();

    vi.mocked(gateway.checkSession).mockRejectedValueOnce(
      new AuthSessionFailure("terminal", "session expired")
    );
    await expect(service.revalidateSession()).resolves.toEqual({ status: "anonymous" });
    expect(repository.clear).toHaveBeenCalledOnce();
  });

  it("replaces the principal in runtime state and canonical storage atomically", async () => {
    const { repository, service } = setup();
    await service.restoreSession();
    const updated = { ...alice, fullname: "Alice Updated" };

    service.replacePrincipal(updated);

    expect(repository.save).toHaveBeenLastCalledWith({
      accessToken: "access",
      principal: updated,
    });
    expect(service.getState()).toEqual({ status: "authenticated", principal: updated });
  });
});
