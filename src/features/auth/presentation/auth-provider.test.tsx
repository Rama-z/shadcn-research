import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AuthGateway } from "../application/auth.gateway";
import { createAuthSessionService } from "../application/auth-session.service";
import type { SessionRepository } from "../application/session.repository";
import { useAuth } from "./auth-context";
import { AuthProvider } from "./auth-provider";

const alice = { username: "alice", featureKeys: ["READ_ACTIVITY"] };

function AuthProbe() {
  const auth = useAuth();
  return <div>{auth.state.status}</div>;
}

describe("Auth Provider", () => {
  it("restores once and owns silent focus revalidation", async () => {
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
    const service = createAuthSessionService({
      repository,
      gateway,
      clearUserCache: vi.fn(),
    });

    render(
      <AuthProvider service={service}>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByText("restoring")).toBeInTheDocument();
    expect(await screen.findByText("authenticated")).toBeInTheDocument();
    expect(gateway.checkSession).toHaveBeenCalledOnce();

    act(() => window.dispatchEvent(new Event("focus")));
    await waitFor(() => expect(gateway.checkSession).toHaveBeenCalledTimes(2));
  });
});
