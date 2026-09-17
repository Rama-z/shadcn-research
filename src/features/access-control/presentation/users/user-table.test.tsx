import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserAccount } from "../../domain/user-account";

const { useUserAccountsMock, useUserAccountMutationsMock } = vi.hoisted(() => ({
  useUserAccountsMock: vi.fn(),
  useUserAccountMutationsMock: vi.fn(),
}));

vi.mock("./user-account.queries", () => ({ useUserAccounts: useUserAccountsMock }));
vi.mock("./user-account.mutations", () => ({
  useUserAccountMutations: useUserAccountMutationsMock,
}));
vi.mock("@/components/atoms/dialog", () => ({
  Dialog: ({ open, children }: { open?: boolean; children?: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children?: ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children?: ReactNode }) => <h2>{children}</h2>,
}));
vi.mock("./user-form-dialog", () => ({
  UserFormDialog: ({ open, user }: { open: boolean; user?: UserAccount | null }) =>
    open ? <div data-testid="user-form-dialog">{user?.username ?? "Create user form"}</div> : null,
}));

import { UserTable } from "./user-table";

const user: UserAccount = {
  id: "user-1",
  fullName: "Alice Example",
  username: "alice",
  roleName: "Operator",
  loginMethod: "LDAP",
  status: "ACTIVE",
};
const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
  remove: { isPending: false, mutateAsync: vi.fn() },
  toggleStatus: { isPending: false, mutate: vi.fn() },
};
const allPermissions = { create: true, update: true, remove: true, toggleStatus: true };

beforeEach(() => {
  useUserAccountsMock.mockReset().mockReturnValue({
    data: { items: [user], totalPages: 2, totalItems: 11 },
    isFetching: false,
  });
  useUserAccountMutationsMock.mockReset().mockReturnValue(mutations);
  mutations.remove.mutateAsync.mockReset().mockResolvedValue(undefined);
  mutations.toggleStatus.mutate.mockReset();
});

describe("UserTable", () => {
  it("uses domain pagination and query parameters", () => {
    render(<UserTable permissions={allPermissions} />);
    expect(screen.getByText("Showing 1-10 of 11 users")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search users"), {
      target: { value: "alice" },
    });
    expect(useUserAccountsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "alice", pageIndex: 0, pageSize: 10 })
    );

    fireEvent.click(screen.getByRole("button", { name: /^Full Name/ }));
    expect(useUserAccountsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: { field: "fullName", direction: "asc" } })
    );
  });

  it("exposes only explicitly authorized mutations", () => {
    render(
      <UserTable
        permissions={{ create: false, update: false, remove: false, toggleStatus: true }}
      />
    );

    const row = screen.getByRole("row", { name: /Alice Example/ });
    expect(screen.queryByRole("button", { name: "Add User" })).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Edit user" })).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Delete user" })).not.toBeInTheDocument();
    fireEvent.click(within(row).getByRole("button", { name: "Toggle user status" }));
    expect(mutations.toggleStatus.mutate).toHaveBeenCalledWith("user-1");
  });
});
