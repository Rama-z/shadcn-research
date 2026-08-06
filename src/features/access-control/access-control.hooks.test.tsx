import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useQueryMock,
  useMutationMock,
  useQueryClientMock,
  toastSuccessMock,
  toastErrorMock,
  createRoleMock,
  updateRoleMock,
  deleteRoleMock,
  toggleRoleStatusMock,
  createUserMock,
  updateUserMock,
  deleteUserMock,
  toggleUserStatusMock,
  getGroupedFeaturesMock,
  getRolesMock,
  getRoleMock,
  getRoleFeaturesMock,
  getUsersMock,
  getUserProfileMock,
  updateUserProfileMock,
} = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  useQueryClientMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
  createRoleMock: vi.fn(),
  updateRoleMock: vi.fn(),
  deleteRoleMock: vi.fn(),
  toggleRoleStatusMock: vi.fn(),
  createUserMock: vi.fn(),
  updateUserMock: vi.fn(),
  deleteUserMock: vi.fn(),
  toggleUserStatusMock: vi.fn(),
  getGroupedFeaturesMock: vi.fn(),
  getRolesMock: vi.fn(),
  getRoleMock: vi.fn(),
  getRoleFeaturesMock: vi.fn(),
  getUsersMock: vi.fn(),
  getUserProfileMock: vi.fn(),
  updateUserProfileMock: vi.fn(),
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

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}));

vi.mock("./access-control.api", () => ({
  createRole: createRoleMock,
  createUser: createUserMock,
  deleteRole: deleteRoleMock,
  deleteUser: deleteUserMock,
  getGroupedFeatures: getGroupedFeaturesMock,
  getRole: getRoleMock,
  getRoleFeatures: getRoleFeaturesMock,
  getRoles: getRolesMock,
  getUserProfile: getUserProfileMock,
  getUsers: getUsersMock,
  toggleRoleStatus: toggleRoleStatusMock,
  toggleUserStatus: toggleUserStatusMock,
  updateRole: updateRoleMock,
  updateUser: updateUserMock,
  updateUserProfile: updateUserProfileMock,
}));

import { normalizeAuthUser, setStoredAuth } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import {
  accessControlKeys,
  useGroupedFeatures,
  useRole,
  useRoleFeatures,
  useRoleMutations,
  useRoles,
  useUserMutations,
  useUserProfile,
  useUserProfileMutations,
  useUsers,
} from "./access-control.hooks";

type QueryOptionsRecord = {
  queryKey?: readonly unknown[];
  queryFn?: (...args: never[]) => unknown;
  enabled?: boolean;
  staleTime?: number;
};

type MutationOptionsRecord = {
  mutationFn?: (variables?: unknown) => unknown;
  onSuccess?: (data: unknown, variables?: unknown) => unknown;
  onError?: (error: unknown) => unknown;
};

const mutationOptions: MutationOptionsRecord[] = [];
const queryClient = {
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  setQueryData: vi.fn(),
};

function getQueryOptions(index: number) {
  return useQueryMock.mock.calls[index]?.[0] as QueryOptionsRecord;
}

beforeEach(() => {
  localStorage.clear();
  useAuthStore.getState().logout();
  mutationOptions.length = 0;
  queryClient.invalidateQueries.mockReset().mockResolvedValue(undefined);
  queryClient.setQueryData.mockReset();
  useQueryClientMock.mockReset().mockReturnValue(queryClient);
  useQueryMock.mockReset().mockReturnValue({ data: undefined, isLoading: false });
  toastSuccessMock.mockReset();
  toastErrorMock.mockReset();

  for (const mock of [
    createRoleMock,
    updateRoleMock,
    deleteRoleMock,
    toggleRoleStatusMock,
    createUserMock,
    updateUserMock,
    deleteUserMock,
    toggleUserStatusMock,
    getGroupedFeaturesMock,
    getRolesMock,
    getRoleMock,
    getRoleFeaturesMock,
    getUsersMock,
    getUserProfileMock,
    updateUserProfileMock,
  ]) {
    mock.mockReset().mockResolvedValue({ status: 200, data: {} });
  }

  useMutationMock.mockReset().mockImplementation((options: MutationOptionsRecord) => {
    mutationOptions.push(options);

    return {
      ...options,
      status: "idle",
      isPending: false,
      mutateAsync: vi.fn(async (variables: unknown) =>
        options.mutationFn ? options.mutationFn(variables) : undefined
      ),
    };
  });
});

describe("access-control query hooks", () => {
  it("builds stable keys and enables detail queries only with an id", () => {
    const params = { page: 1, size: 20, status: "ACTIVE" };
    renderHook(() => useGroupedFeatures());
    renderHook(() => useRoles(params));
    renderHook(() => useRole());
    renderHook(() => useRole(7));
    renderHook(() => useRoleFeatures());
    renderHook(() => useRoleFeatures("7"));
    renderHook(() => useUsers(params));
    renderHook(() => useUserProfile());

    expect(accessControlKeys.all).toEqual(["access-control"]);
    expect(accessControlKeys.features()).toEqual(["access-control", "features"]);
    expect(accessControlKeys.roles(params)).toEqual(["access-control", "roles", params]);
    expect(accessControlKeys.role(7)).toEqual(["access-control", "role", 7]);
    expect(accessControlKeys.roleFeatures("7")).toEqual(["access-control", "role-features", "7"]);
    expect(accessControlKeys.users(params)).toEqual(["access-control", "users", params]);
    expect(accessControlKeys.profile()).toEqual(["access-control", "profile"]);
    expect(getQueryOptions(0)).toMatchObject({
      queryKey: ["access-control", "features"],
      staleTime: 5 * 60 * 1000,
    });
    expect(getQueryOptions(2).enabled).toBe(false);
    expect(getQueryOptions(3).enabled).toBe(true);
    expect(getQueryOptions(4).enabled).toBe(false);
    expect(getQueryOptions(5).enabled).toBe(true);
  });

  it("exposes role, user, and feature query functions", async () => {
    renderHook(() => useGroupedFeatures());
    renderHook(() => useRoles({ page: 1 }));
    renderHook(() => useRole(7));
    renderHook(() => useRoleFeatures(7));
    renderHook(() => useUsers({ size: 10 }));
    renderHook(() => useUserProfile());

    const options = [0, 1, 2, 3, 4, 5].map(getQueryOptions);
    for (const option of options) {
      if (!option.queryFn) throw new Error("Access-control query function is missing");
      await option.queryFn({} as never);
    }

    expect(getGroupedFeaturesMock).toHaveBeenCalledOnce();
    expect(getRolesMock).toHaveBeenCalledWith({ page: 1 });
    expect(getRoleMock).toHaveBeenCalledWith(7);
    expect(getRoleFeaturesMock).toHaveBeenCalledWith(7);
    expect(getUsersMock).toHaveBeenCalledWith({ size: 10 });
    expect(getUserProfileMock).toHaveBeenCalledOnce();
  });
});

describe("access-control mutation hooks", () => {
  it("creates role mutations with success invalidation and error toasts", async () => {
    const rolePayload = { name: "Admin", description: "Administrator", featuresId: [1] };
    const { result } = renderHook(() => useRoleMutations());

    await result.current.create.mutateAsync(rolePayload);
    await result.current.update.mutateAsync({ id: 7, payload: rolePayload });
    await result.current.remove.mutateAsync(7);
    await result.current.toggleStatus.mutateAsync("7");

    expect(createRoleMock).toHaveBeenCalledWith(rolePayload);
    expect(updateRoleMock).toHaveBeenCalledWith(7, rolePayload);
    expect(deleteRoleMock).toHaveBeenCalledWith(7);
    expect(toggleRoleStatusMock).toHaveBeenCalledWith("7");

    await mutationOptions[0]?.onSuccess?.(undefined);
    await mutationOptions[1]?.onSuccess?.(undefined);
    await mutationOptions[2]?.onSuccess?.(undefined);
    await mutationOptions[3]?.onSuccess?.(undefined);
    expect(toastSuccessMock).toHaveBeenCalledWith("Role created");
    expect(toastSuccessMock).toHaveBeenCalledWith("Role updated");
    expect(toastSuccessMock).toHaveBeenCalledWith("Role deleted");
    expect(toastSuccessMock).toHaveBeenCalledWith("Role status updated");
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(4);

    await mutationOptions[2]?.onError?.(new Error("Cannot delete"));
    await mutationOptions[3]?.onError?.({ reason: "unknown" });
    expect(toastErrorMock).toHaveBeenCalledWith("Cannot delete");
    expect(toastErrorMock).toHaveBeenCalledWith("Failed to update role status");
  });

  it("creates user mutations and invalidates access-control data", async () => {
    const userPayload = {
      fullName: "Alice Example",
      username: "alice",
      role: 3,
      loginMethod: "LOCAL" as const,
    };
    const { result } = renderHook(() => useUserMutations());

    await result.current.create.mutateAsync(userPayload);
    await result.current.update.mutateAsync({ id: "u-1", payload: userPayload });
    await result.current.toggleStatus.mutateAsync("u-1");
    await result.current.remove.mutateAsync("u-1");

    expect(createUserMock).toHaveBeenCalledWith(userPayload);
    expect(updateUserMock).toHaveBeenCalledWith("u-1", userPayload);
    expect(toggleUserStatusMock).toHaveBeenCalledWith("u-1");
    expect(deleteUserMock).toHaveBeenCalledWith("u-1");

    for (const options of mutationOptions) {
      await options.onSuccess?.(undefined);
    }
    expect(toastSuccessMock).toHaveBeenCalledWith("User created");
    expect(toastSuccessMock).toHaveBeenCalledWith("User updated");
    expect(toastSuccessMock).toHaveBeenCalledWith("User status updated");
    expect(toastSuccessMock).toHaveBeenCalledWith("User deleted");
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(4);
  });

  it("updates the stored user and profile query after a profile mutation", async () => {
    const currentUser = normalizeAuthUser({
      username: "alice",
      fullname: "Alice Example",
      email: "old@example.com",
      role: "USER",
      features: ["READ_ROLE"],
    });
    useAuthStore.getState().login(currentUser);
    setStoredAuth({ token: "access-token", user: currentUser });
    const profileResponse = {
      status: 200,
      data: {
        fullName: "Alice Updated",
        username: "alice",
        email: "new@example.com",
        role: "ADMIN",
        loginMethod: "LOCAL",
      },
    };
    const { result } = renderHook(() => useUserProfileMutations());

    await result.current.update.mutateAsync({ fullName: "Alice Updated" });
    expect(updateUserProfileMock).toHaveBeenCalledWith({ fullName: "Alice Updated" });

    await mutationOptions[0]?.onSuccess?.(profileResponse);
    expect(useAuthStore.getState().user).toMatchObject({
      fullname: "Alice Updated",
      email: "new@example.com",
      role: "ADMIN",
    });
    expect(JSON.parse(localStorage.getItem("auth") ?? "{}")).toMatchObject({
      user: { fullname: "Alice Updated", role: "ADMIN" },
    });
    expect(queryClient.setQueryData).toHaveBeenCalledWith(
      ["access-control", "profile"],
      profileResponse
    );
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["access-control", "users", undefined],
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Profile updated");
  });
});
