import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { hasFeature, listUserAccounts } = vi.hoisted(() => ({
  hasFeature: vi.fn(),
  listUserAccounts: vi.fn(),
}));

vi.mock("@/app/auth", () => ({ useAuth: () => ({ hasFeature }) }));
vi.mock("../../composition", () => ({
  userAccountRepository: {
    listUserAccounts,
    createUserAccount: vi.fn(),
    updateUserAccount: vi.fn(),
    deleteUserAccount: vi.fn(),
    toggleUserAccountStatus: vi.fn(),
  },
  roleRepository: { listRoles: vi.fn() },
}));

import { UsersPage } from "./users-page";

describe("UsersPage", () => {
  beforeEach(() => {
    hasFeature.mockReset().mockImplementation((key: string) => key === "READ_USER");
    listUserAccounts.mockReset().mockResolvedValue({
      items: [
        {
          id: "user-1",
          fullName: "Alice Example",
          username: "alice",
          roleName: "Operator",
          status: "ACTIVE",
          loginMethod: "LDAP",
        },
      ],
      totalPages: 1,
      totalItems: 1,
    });
  });

  it("shows User Accounts but no mutation actions to a read-only principal", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <UsersPage />
      </QueryClientProvider>
    );

    expect(await screen.findByText("Alice Example")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add User" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit user" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Toggle user status" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete user" })).not.toBeInTheDocument();
  });
});
