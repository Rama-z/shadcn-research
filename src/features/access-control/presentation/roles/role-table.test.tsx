import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Role } from "../../domain/role";

const { useRolesMock, useRoleMutationsMock } = vi.hoisted(() => ({
  useRolesMock: vi.fn(),
  useRoleMutationsMock: vi.fn(),
}));

vi.mock("./role.queries", () => ({
  useRoles: useRolesMock,
}));

vi.mock("./role.mutations", () => ({
  useRoleMutations: useRoleMutationsMock,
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

vi.mock("./role-form-dialog", () => ({
  RoleFormDialog: ({
    open,
    role,
    onOpenChange,
  }: {
    open: boolean;
    role?: Role | null;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div data-testid="role-form-dialog">
        <span>{role?.name ?? "Create role form"}</span>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close role form
        </button>
      </div>
    ) : null,
}));

import { RoleTable } from "./role-table";

const role: Role = {
  id: 7,
  name: "Platform Admin",
  description: "Manage the platform",
  assignedUsers: 3,
  featureCount: 8,
  active: true,
  createdAt: "2026-01-10T00:00:00.000Z",
  lastModifiedAt: "2026-02-10T00:00:00.000Z",
};

const queryState = {
  data: { items: [role], totalPages: 2, totalItems: 11 },
  isFetching: false,
};

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
  remove: { isPending: false, mutate: vi.fn() },
  toggleStatus: { isPending: false, mutate: vi.fn() },
};

function getLatestParams() {
  return useRolesMock.mock.calls[useRolesMock.mock.calls.length - 1]?.[0] as Record<
    string,
    unknown
  >;
}

const permissions = { create: true, update: true, remove: true, toggleStatus: true };

beforeEach(() => {
  useRolesMock.mockReset().mockReturnValue(queryState);
  useRoleMutationsMock.mockReset().mockReturnValue(mutations);

  mutations.create.isPending = false;
  mutations.update.isPending = false;
  mutations.remove.isPending = false;
  mutations.toggleStatus.isPending = false;
  mutations.create.mutateAsync.mockReset();
  mutations.update.mutateAsync.mockReset();
  mutations.remove.mutate.mockReset();
  mutations.toggleStatus.mutate.mockReset();

  mutations.remove.mutate.mockImplementation((_id: number, options?: { onSuccess?: () => void }) =>
    options?.onSuccess?.()
  );
});

describe("RoleTable", () => {
  it("renders roles and the pagination summary", () => {
    render(<RoleTable permissions={permissions} />);

    expect(screen.getByRole("columnheader", { name: /Name/ })).toBeInTheDocument();
    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
    expect(screen.getByText("Manage the platform")).toBeInTheDocument();
    expect(screen.getByText("Showing 1-10 of 11 roles")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("updates search and cycles sort direction in the query params", () => {
    render(<RoleTable permissions={permissions} />);

    fireEvent.change(screen.getByPlaceholderText("Search roles"), {
      target: { value: "admin" },
    });
    expect(getLatestParams()).toMatchObject({ search: "admin", pageIndex: 0 });

    const nameSort = () => screen.getByRole("button", { name: /^Name/ });
    fireEvent.click(nameSort());
    expect(getLatestParams()).toMatchObject({
      sort: { field: "name", direction: "asc" },
      pageIndex: 0,
    });

    fireEvent.click(nameSort());
    expect(getLatestParams()).toMatchObject({
      sort: { field: "name", direction: "desc" },
      pageIndex: 0,
    });

    fireEvent.click(nameSort());
    expect(getLatestParams()).not.toHaveProperty("sort");
  });

  it("changes page, toggles status, and opens the edit form", () => {
    render(<RoleTable permissions={permissions} />);

    const pageLabel = screen.getByText("Page 1 of 2");
    const pagination = pageLabel.parentElement?.parentElement;
    expect(pagination).not.toBeNull();
    fireEvent.click(within(pagination as HTMLElement).getAllByRole("button")[1]);
    expect(getLatestParams()).toMatchObject({ pageIndex: 1 });

    const roleRow = screen.getByRole("row", { name: /Platform Admin/ });
    const actionButtons = within(roleRow).getAllByRole("button");
    fireEvent.click(actionButtons[1]);
    expect(mutations.toggleStatus.mutate).toHaveBeenCalledWith(7);

    fireEvent.click(actionButtons[0]);
    expect(screen.getByTestId("role-form-dialog")).toHaveTextContent("Platform Admin");
  });

  it("opens the create form and deletes a role after confirmation", () => {
    render(<RoleTable permissions={permissions} />);

    fireEvent.click(screen.getByRole("button", { name: "Add Role" }));
    expect(screen.getByTestId("role-form-dialog")).toHaveTextContent("Create role form");

    fireEvent.click(
      within(screen.getByRole("row", { name: /Platform Admin/ })).getAllByRole("button")[2]
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Delete role?");
    expect(screen.getByRole("dialog")).toHaveTextContent("Platform Admin");

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Delete role" })
    );
    expect(mutations.remove.mutate).toHaveBeenCalledWith(7, expect.any(Object));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders loading and empty states", () => {
    useRolesMock.mockReturnValueOnce({ ...queryState, isFetching: true });
    const view = render(<RoleTable permissions={permissions} />);
    expect(screen.getByText("Loading roles...")).toBeInTheDocument();

    useRolesMock.mockReturnValue({
      data: { items: [], totalPages: 0, totalItems: 0 },
      isFetching: false,
    });
    view.rerender(<RoleTable permissions={permissions} />);
    expect(screen.getByText("No roles found.")).toBeInTheDocument();
    expect(screen.getByText("Showing 0-0 of 0 roles")).toBeInTheDocument();
  });
});
