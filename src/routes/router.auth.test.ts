import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { createAppRouter } from "./router";

type Principal = {
  username: string;
  role?: string;
  featureKeys: readonly string[];
};

const auth = (
  state: { status: "anonymous" } | { status: "authenticated"; principal: Principal }
) => ({ getState: () => state });

async function load(path: string, authService: ReturnType<typeof auth>) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createAppRouter(new QueryClient(), authService, history);
  await router.load();
  return router.state.location.pathname;
}

describe("Auth route guards", () => {
  it("redirects an anonymous protected navigation to the login route", async () => {
    await expect(load("/activity-log", auth({ status: "anonymous" }))).resolves.toBe("/login");
  });

  it("redirects an authenticated principal without permission to no-access", async () => {
    await expect(
      load(
        "/activity-log",
        auth({
          status: "authenticated",
          principal: { username: "alice", featureKeys: [] },
        })
      )
    ).resolves.toBe("/no-access");
  });

  it("keeps a permitted principal on the protected route", async () => {
    await expect(
      load(
        "/activity-log",
        auth({
          status: "authenticated",
          principal: { username: "alice", featureKeys: ["READ_ACTIVITY"] },
        })
      )
    ).resolves.toBe("/activity-log");
  });

  it("keeps /permissions as a READ_ROLE compatibility redirect", async () => {
    await expect(
      load(
        "/permissions",
        auth({
          status: "authenticated",
          principal: { username: "alice", featureKeys: ["READ_ROLE"] },
        })
      )
    ).resolves.toBe("/roles");
  });

  it("redirects an authenticated visit to login back to the application root", async () => {
    await expect(
      load(
        "/login",
        auth({
          status: "authenticated",
          principal: { username: "alice", role: "Key User", featureKeys: [] },
        })
      )
    ).resolves.toBe("/");
  });
});
