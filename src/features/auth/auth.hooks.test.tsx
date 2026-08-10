import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useMutationMock,
  useQueryMock,
  useQueryClientMock,
  useRouterMock,
  loginApiMock,
  logoutApiMock,
  checkSessionMock,
  getMeMock,
} = vi.hoisted(() => ({
  useMutationMock: vi.fn(),
  useQueryMock: vi.fn(),
  useQueryClientMock: vi.fn(),
  useRouterMock: vi.fn(),
  loginApiMock: vi.fn(),
  logoutApiMock: vi.fn(),
  checkSessionMock: vi.fn(),
  getMeMock: vi.fn(),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();

  return {
    ...actual,
    useMutation: useMutationMock,
    useQuery: useQueryMock,
    useQueryClient: useQueryClientMock,
  };
});

vi.mock("@tanstack/react-router", () => ({
  useRouter: useRouterMock,
}));

vi.mock("./auth.api", () => ({
  checkSession: checkSessionMock,
  getMe: getMeMock,
  login: loginApiMock,
  logout: logoutApiMock,
}));

import { normalizeAuthUser } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import { useAuth, useLoginMutation, useLogoutMutation } from "./auth.hooks";

type MutationOptionsRecord = {
  mutationFn?: (variables?: unknown) => unknown;
  onSuccess?: (data: unknown) => unknown;
  onSettled?: () => unknown;
};

const mutationOptions: MutationOptionsRecord[] = [];
const queryClient = {
  setQueryData: vi.fn(),
  removeQueries: vi.fn(),
};
const router = {
  invalidate: vi.fn().mockResolvedValue(undefined),
  navigate: vi.fn(),
};

const loginResponse = {
  data: {
    accessToken: "access-token",
    features: ["READ_ROLE"],
    fullname: "Alice Example",
    refreshToken: "refresh-token",
    role: "USER",
    token: "access-token",
    username: "alice",
  },
};

const sessionUser = normalizeAuthUser({
  username: "alice",
  fullname: "Alice Session",
  role: "USER",
  features: ["READ_CDC_CONNECTOR"],
});

beforeEach(() => {
  localStorage.clear();
  useAuthStore.getState().logout();
  mutationOptions.length = 0;
  queryClient.setQueryData.mockReset();
  queryClient.removeQueries.mockReset();
  router.invalidate.mockReset().mockResolvedValue(undefined);
  router.navigate.mockReset();
  useQueryClientMock.mockReset().mockReturnValue(queryClient);
  useRouterMock.mockReset().mockReturnValue(router);
  useQueryMock.mockReset().mockReturnValue({ data: sessionUser, isLoading: false });
  loginApiMock.mockReset().mockResolvedValue(loginResponse);
  logoutApiMock.mockReset().mockResolvedValue({ status: 200 });
  checkSessionMock.mockReset().mockResolvedValue(sessionUser);
  getMeMock.mockReset().mockResolvedValue(sessionUser);
  useMutationMock.mockReset().mockImplementation((options: MutationOptionsRecord) => {
    mutationOptions.push(options);

    return {
      ...options,
      status: "idle",
      isPending: false,
      mutate: vi.fn(),
      mutateAsync: vi.fn(async (variables: unknown) =>
        options.mutationFn ? options.mutationFn(variables) : undefined
      ),
    };
  });
});

describe("auth hooks", () => {
  it("configures the standalone login mutation and stores a checked session", async () => {
    renderHook(() => useLoginMutation());
    const options = mutationOptions[0];
    if (!options?.mutationFn || !options.onSuccess)
      throw new Error("Login mutation options are missing");

    await expect(options.mutationFn({ username: "alice", password: "secret" })).resolves.toBe(
      loginResponse
    );
    await options.onSuccess(loginResponse);

    expect(loginApiMock).toHaveBeenCalledWith({ username: "alice", password: "secret" });
    expect(checkSessionMock).toHaveBeenCalledOnce();
    expect(useAuthStore.getState()).toMatchObject({ user: sessionUser, isAuthenticated: true });
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}")).toMatchObject({
      token: "access-token",
      refreshToken: "refresh-token",
      user: { username: "alice" },
    });
  });

  it("falls back to the login response user when session validation fails", async () => {
    checkSessionMock.mockRejectedValueOnce(new Error("Session endpoint unavailable"));
    renderHook(() => useLoginMutation());
    const options = mutationOptions[0];
    if (!options?.onSuccess) throw new Error("Login success callback is missing");

    await options.onSuccess(loginResponse);

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user).toMatchObject({ username: "alice", role: "USER" });
  });

  it("clears storage and auth state on standalone logout", async () => {
    localStorage.setItem("auth", JSON.stringify({ token: "access-token" }));
    localStorage.setItem("token", "access-token");
    useAuthStore.getState().login(sessionUser);
    renderHook(() => useLogoutMutation());
    const options = mutationOptions[0];
    if (!options?.mutationFn || !options.onSettled)
      throw new Error("Logout mutation options are missing");

    await options.mutationFn({ reason: "manual" });
    await options.onSettled();

    expect(logoutApiMock).toHaveBeenCalledWith({ reason: "manual" });
    expect(localStorage.getItem("auth")).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthenticated: false });
  });

  it("exposes current-user query state and configures in-router login/logout flows", async () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current).toMatchObject({
      user: sessionUser,
      isLoading: false,
      isAuthenticated: true,
      loginStatus: "idle",
      logoutStatus: "idle",
    });
    expect(useQueryMock).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["auth", "me"] })
    );
    expect(mutationOptions).toHaveLength(2);

    const loginOptions = mutationOptions[0];
    if (!loginOptions?.onSuccess) throw new Error("In-router login callback is missing");
    await loginOptions.onSuccess(loginResponse);

    expect(queryClient.setQueryData).toHaveBeenCalledWith(["auth", "me"], "alice");
    expect(router.invalidate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith({ to: "/" });

    const logoutOptions = mutationOptions[1];
    if (!logoutOptions?.onSettled) throw new Error("In-router logout callback is missing");
    localStorage.setItem("auth", JSON.stringify({ token: "access-token" }));
    await logoutOptions.onSettled();

    expect(localStorage.getItem("auth")).toBeNull();
    expect(queryClient.setQueryData).toHaveBeenCalledWith(["auth", "me"], null);
    expect(queryClient.removeQueries).toHaveBeenCalledWith({ queryKey: ["auth", "me"] });
    expect(router.navigate).toHaveBeenCalledWith({ to: "/login" });
  });
});
