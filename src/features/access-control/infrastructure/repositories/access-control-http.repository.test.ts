import { describe, expect, it, vi } from "vitest";

import { AccessControlFailure } from "../../application/access-control.failure";
import { createAccessControlHttpRepository } from "./access-control-http.repository";

describe("Access Control HTTP gateway", () => {
  it("maps the Role list contract without exposing the backend envelope", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        status: 200,
        data: {
          content: [
            {
              id: 7,
              name: "Platform Admin",
              description: null,
              assignedUsers: 3,
              featureCount: 8,
              status: true,
              createdDate: "2026-01-10T00:00:00.000Z",
              lastModifiedDate: "2026-02-10T00:00:00.000Z",
              ignoredByFrontend: "safe to ignore",
            },
          ],
          totalPages: 2,
          totalElements: 11,
        },
      },
    });
    const gateway = createAccessControlHttpRepository({
      get,
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(
      gateway.listRoles({
        search: "admin",
        pageIndex: 0,
        pageSize: 10,
        sort: { field: "name", direction: "asc" },
      })
    ).resolves.toEqual({
      items: [
        {
          id: 7,
          name: "Platform Admin",
          description: undefined,
          assignedUsers: 3,
          featureCount: 8,
          active: true,
          createdAt: "2026-01-10T00:00:00.000Z",
          lastModifiedAt: "2026-02-10T00:00:00.000Z",
        },
      ],
      totalPages: 2,
      totalItems: 11,
    });
    expect(get).toHaveBeenCalledWith("user/api/v1/roles", {
      params: {
        smartSearch: "admin",
        page: 0,
        size: 10,
        sortBy: "name",
        sortDir: "ASC",
      },
    });
  });

  it("maps the backend Feature Catalog while preserving backend grant IDs", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            category: "Role Management",
            features: [
              {
                id: 301,
                featureKey: "READ_ROLE",
                featureName: "Read Role",
                description: null,
              },
            ],
          },
        ],
      },
    });
    const gateway = createAccessControlHttpRepository({
      get,
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(gateway.listFeatureGroups()).resolves.toEqual([
      {
        category: "Role Management",
        features: [
          {
            id: 301,
            key: "READ_ROLE",
            name: "Read Role",
            description: undefined,
            category: "Role Management",
          },
        ],
      },
    ]);
    expect(get).toHaveBeenCalledWith("user/api/v1/features/grouped");
  });

  it("maps a Role command to the backend contract and exposes no transport response", async () => {
    const post = vi.fn().mockResolvedValue({ data: { status: 201, data: { id: 7 } } });
    const gateway = createAccessControlHttpRepository({
      get: vi.fn(),
      post,
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(
      gateway.createRole({
        name: "Platform Admin",
        description: "Manage platform access",
        companyType: "tritronik",
        active: true,
        featureIds: [301, 302],
      })
    ).resolves.toBeUndefined();
    expect(post).toHaveBeenCalledWith("user/api/v1/roles", {
      name: "Platform Admin",
      description: "Manage platform access",
      companyType: "tritronik",
      isActive: true,
      featuresId: [301, 302],
    });
  });

  it("maps a Role's grouped backend grants to stable Feature Grants", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        data: [
          {
            Dashboard: [
              { featureId: "301", featureName: "Read Dashboard", isGranted: true },
              { featureId: "302", featureName: "Update Dashboard", isGranted: false },
            ],
          },
        ],
      },
    });
    const gateway = createAccessControlHttpRepository({
      get,
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(gateway.listRoleFeatureGrants(7)).resolves.toEqual([
      { featureId: 301, featureName: "Read Dashboard", granted: true },
      { featureId: 302, featureName: "Update Dashboard", granted: false },
    ]);
    expect(get).toHaveBeenCalledWith("user/api/v1/roles/features/7");
  });

  it("maps the remaining Role lifecycle commands to their endpoints", async () => {
    const put = vi.fn().mockResolvedValue({ data: { status: 200, data: {} } });
    const remove = vi.fn().mockResolvedValue({ data: { status: 200, data: {} } });
    const gateway = createAccessControlHttpRepository({
      get: vi.fn(),
      post: vi.fn(),
      put,
      delete: remove,
    });
    const command = {
      name: "Operator",
      description: undefined,
      companyType: "tritronik",
      active: false,
      featureIds: [301],
    };

    await expect(gateway.updateRole(7, command)).resolves.toBeUndefined();
    await expect(gateway.deleteRole(7)).resolves.toBeUndefined();
    await expect(gateway.toggleRoleStatus(7)).resolves.toBeUndefined();

    expect(put).toHaveBeenNthCalledWith(1, "user/api/v1/roles/7", {
      name: "Operator",
      companyType: "tritronik",
      isActive: false,
      featuresId: [301],
    });
    expect(remove).toHaveBeenCalledWith("user/api/v1/roles/7");
    expect(put).toHaveBeenNthCalledWith(2, "user/api/v1/roles/status/7");
  });

  it("maps transport details to a stable Access Control failure", async () => {
    const gateway = createAccessControlHttpRepository({
      get: vi.fn().mockRejectedValue({ statusCode: 403, message: "internal backend wording" }),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(gateway.listRoles({ pageIndex: 0, pageSize: 10 })).rejects.toEqual(
      expect.objectContaining<Partial<AccessControlFailure>>({
        name: "AccessControlFailure",
        kind: "forbidden",
        message: "Access to this operation was denied.",
      })
    );
  });

  it("maps the User Account list contract without exposing the backend envelope", async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: "user-1",
              fullName: "Alice Example",
              username: "alice",
              email: "alice@example.com",
              role: "Operator",
              status: "ACTIVE",
              loginMethod: "LDAP",
              enabled: true,
              lastLoggedIn: "2026-09-15T01:00:00.000Z",
            },
          ],
          totalPages: 1,
          totalElements: 1,
        },
      },
    });
    const gateway = createAccessControlHttpRepository({
      get,
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(gateway.listUserAccounts({ pageIndex: 0, pageSize: 10 })).resolves.toEqual({
      items: [
        {
          id: "user-1",
          fullName: "Alice Example",
          username: "alice",
          email: "alice@example.com",
          roleName: "Operator",
          status: "ACTIVE",
          loginMethod: "LDAP",
          enabled: true,
          lastLoggedInAt: "2026-09-15T01:00:00.000Z",
        },
      ],
      totalPages: 1,
      totalItems: 1,
    });
    expect(get).toHaveBeenCalledWith("user/api/v1/users", {
      params: { page: 0, size: 10 },
    });
  });

  it("maps User Account lifecycle commands without exposing transport responses", async () => {
    const post = vi.fn().mockResolvedValue({ data: {} });
    const put = vi.fn().mockResolvedValue({ data: {} });
    const remove = vi.fn().mockResolvedValue({ data: {} });
    const gateway = createAccessControlHttpRepository({ get: vi.fn(), post, put, delete: remove });
    const command = {
      fullName: "Alice",
      username: "alice",
      roleId: 7,
      loginMethod: "LDAP" as const,
      email: "alice@example.com",
    };

    await expect(gateway.createUserAccount(command)).resolves.toBeUndefined();
    await expect(gateway.updateUserAccount("user-1", command)).resolves.toBeUndefined();
    await expect(gateway.toggleUserAccountStatus("user-1")).resolves.toBeUndefined();
    await expect(gateway.deleteUserAccount("user-1")).resolves.toBeUndefined();

    expect(post).toHaveBeenCalledWith("user/api/v1/users", {
      fullName: "Alice",
      username: "alice",
      role: 7,
      email: "alice@example.com",
      loginMethod: "LDAP",
    });
    expect(put).toHaveBeenCalledWith("user/api/v1/users/user-1", expect.any(Object));
    expect(put).toHaveBeenCalledWith("user/api/v1/users/status/user-1");
    expect(remove).toHaveBeenCalledWith("user/api/v1/users/user-1");
  });

  it("validates Own Profile and sends only personal fields on update", async () => {
    const put = vi.fn().mockResolvedValue({
      data: {
        data: {
          id: "user-1",
          username: "alice",
          fullName: "Alice Updated",
          email: null,
          role: "ADMIN",
          loginMethod: "LDAP",
        },
      },
    });
    const gateway = createAccessControlHttpRepository({
      get: vi.fn(),
      post: vi.fn(),
      put,
      delete: vi.fn(),
    });

    await expect(
      gateway.updateOwnProfile({ fullName: "Alice Updated", phone: "0812" })
    ).resolves.toEqual({
      id: "user-1",
      username: "alice",
      fullName: "Alice Updated",
      email: undefined,
      phone: undefined,
      organization: undefined,
      department: undefined,
      position: undefined,
      pictureUrl: undefined,
      roleName: "ADMIN",
      loginMethod: "LDAP",
    });
    expect(put).toHaveBeenCalledWith("user/api/v1/users/profile", {
      fullName: "Alice Updated",
      phone: "0812",
    });
  });

  it("fails an invalid Own Profile response as a contract failure", async () => {
    const gateway = createAccessControlHttpRepository({
      get: vi.fn().mockResolvedValue({ data: { data: { username: "missing-id" } } }),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    });

    await expect(gateway.getOwnProfile()).rejects.toMatchObject({ kind: "contract" });
  });
});
