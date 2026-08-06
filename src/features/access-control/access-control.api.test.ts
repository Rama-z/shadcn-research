import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, putMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock("@/lib/axios", () => ({
  axiosInstance: {
    get: getMock,
    post: postMock,
    put: putMock,
    delete: deleteMock,
  },
}));

import {
  createRole,
  createUser,
  deleteRole,
  deleteUser,
  getGroupedFeatures,
  getRole,
  getRoleFeatures,
  getRoleUsers,
  getRoles,
  getUser,
  getUserProfile,
  getUsers,
  searchLdapUsers,
  toggleRoleStatus,
  toggleUserStatus,
  updateRole,
  updateUser,
  updateUserProfile,
} from "./access-control.api";

describe("access-control API", () => {
  beforeEach(() => {
    getMock.mockReset().mockResolvedValue({ data: { status: 200, data: [] } });
    postMock.mockReset().mockResolvedValue({ data: { status: 201, data: {} } });
    putMock.mockReset().mockResolvedValue({ data: { status: 200, data: {} } });
    deleteMock.mockReset().mockResolvedValue({ data: { status: 200, data: {} } });
  });

  it("strips empty table params while preserving zero and false values", async () => {
    const params = {
      smartSearch: "",
      page: 0,
      size: 20,
      sortBy: undefined,
      sortDir: "DESC" as const,
      isAssignedToUser: false,
    };

    await expect(getRoles(params)).resolves.toEqual({ status: 200, data: [] });
    await expect(getRoles()).resolves.toEqual({ status: 200, data: [] });
    await expect(getRoleUsers("7", params)).resolves.toEqual({ status: 200, data: [] });
    await expect(getUsers()).resolves.toEqual({ status: 200, data: [] });

    expect(getMock).toHaveBeenNthCalledWith(1, "user/api/v1/roles", {
      params: { page: 0, size: 20, sortDir: "DESC", isAssignedToUser: false },
    });
    expect(getMock).toHaveBeenNthCalledWith(2, "user/api/v1/roles", { params: undefined });
    expect(getMock).toHaveBeenNthCalledWith(3, "user/api/v1/roles/users/7", {
      params: { page: 0, size: 20, sortDir: "DESC", isAssignedToUser: false },
    });
    expect(getMock).toHaveBeenNthCalledWith(4, "user/api/v1/users", { params: undefined });
  });

  it("calls role and feature endpoints", async () => {
    const rolePayload = { name: "Admin", description: "Administrator", featuresId: [1, 2] };
    const response = { status: 200, data: { id: 7 } };
    getMock.mockResolvedValue({ data: response });
    postMock.mockResolvedValue({ data: response });
    putMock.mockResolvedValue({ data: response });
    deleteMock.mockResolvedValue({ data: response });

    await expect(getRole(7)).resolves.toBe(response);
    await expect(createRole(rolePayload)).resolves.toBe(response);
    await expect(updateRole("7", rolePayload)).resolves.toBe(response);
    await expect(deleteRole(7)).resolves.toBe(response);
    await expect(toggleRoleStatus("7")).resolves.toBe(response);
    await expect(getRoleFeatures(7)).resolves.toBe(response);
    await expect(getGroupedFeatures()).resolves.toBe(response);

    expect(getMock).toHaveBeenCalledWith("user/api/v1/roles/7");
    expect(postMock).toHaveBeenCalledWith("user/api/v1/roles", rolePayload);
    expect(putMock).toHaveBeenCalledWith("user/api/v1/roles/7", rolePayload);
    expect(deleteMock).toHaveBeenCalledWith("user/api/v1/roles/7");
    expect(putMock).toHaveBeenCalledWith("user/api/v1/roles/status/7");
    expect(getMock).toHaveBeenCalledWith("user/api/v1/roles/features/7");
    expect(getMock).toHaveBeenCalledWith("user/api/v1/features/grouped");
  });

  it("calls user, LDAP, and profile endpoints", async () => {
    const userPayload = {
      fullName: "Alice Example",
      username: "alice",
      role: 3,
      loginMethod: "LDAP" as const,
      email: "alice@example.com",
    };
    const profilePayload = { fullName: "Alice Updated", email: "alice@example.com" };
    const response = { status: 200, data: { id: "u-1" } };
    getMock.mockResolvedValue({ data: response });
    postMock.mockResolvedValue({ data: response });
    putMock.mockResolvedValue({ data: response });
    deleteMock.mockResolvedValue({ data: response });

    await expect(getUser("u-1")).resolves.toBe(response);
    await expect(createUser(userPayload)).resolves.toBe(response);
    await expect(updateUser("u-1", userPayload)).resolves.toBe(response);
    await expect(deleteUser("u-1")).resolves.toBe(response);
    await expect(toggleUserStatus("u-1")).resolves.toBe(response);
    await expect(searchLdapUsers("alice")).resolves.toBe(response);
    await expect(getUserProfile()).resolves.toBe(response);
    await expect(updateUserProfile(profilePayload)).resolves.toBe(response);

    expect(getMock).toHaveBeenCalledWith("user/api/v1/users/u-1");
    expect(postMock).toHaveBeenCalledWith("user/api/v1/users", userPayload);
    expect(putMock).toHaveBeenCalledWith("user/api/v1/users/u-1", userPayload);
    expect(deleteMock).toHaveBeenCalledWith("user/api/v1/users/u-1");
    expect(putMock).toHaveBeenCalledWith("user/api/v1/users/status/u-1");
    expect(getMock).toHaveBeenCalledWith("user/api/v1/users/ldap", { params: { name: "alice" } });
    expect(getMock).toHaveBeenCalledWith("user/api/v1/users/profile");
    expect(putMock).toHaveBeenCalledWith("user/api/v1/users/profile", profilePayload);
  });

  it("propagates HTTP failures to callers", async () => {
    const error = new Error("Access-control service unavailable");
    getMock.mockRejectedValue(error);

    await expect(getRoles()).rejects.toBe(error);
  });
});
