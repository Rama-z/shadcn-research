import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserDto } from "@/features/access-control/access-control.types";

const { useUsersMock, useUserMutationsMock } = vi.hoisted(() => ({
  useUsersMock: vi.fn(),
  useUserMutationsMock: vi.fn(),
}));

vi.mock("@/features/access-control/access-control.hooks", () => ({
  useUsers: useUsersMock,
  useUserMutations: useUserMutationsMock,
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
  UserFormDialog: ({
    open,
    user,
    onOpenChange,
  }: {
    open: boolean;
    user?: UserDto | null;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div data-testid="user-form-dialog">
        <span>{user?.username ?? "Create user form"}</span>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close user form
        </button>
      </div>
    ) : null,
}));

import { UserTable } from "./user-table";

const user: UserDto = {
  id: "user-1",
  fullName: "Alice Example",
  username: "alice",
  role: "Platform Admin",
  loginMethod: "LDAP",
  email: "alice@example.com",
  status: "ACTIVE",
  lastLoggedIn: "2026-02-10T00:00:00.000Z",
};

const queryState = {
  data: {
    data: {
      content: [user],
      totalPages: 2,
      totalElements: 11,
    },
  },
  isFetching: false,
};

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
  remove: { isPending: false, mutateAsync: vi.fn() },
  toggleStatus: { isPending: false, mutate: vi.fn() },
};

function getLatestParams() {
  return useUsersMock.mock.calls[useUsersMock.mock.calls.length - 1]?.[0] as Record<
    string,
    unknown
  >;
}

beforeEach(() => {
  useUsersMock.mockReset().mockReturnValue(queryState);
  useUserMutationsMock.mockReset().mockReturnValue(mutations);

  mutations.create.isPending = false;
  mutations.update.isPending = false;
  mutations.remove.isPending = false;
  mutations.toggleStatus.isPending = false;
  mutations.create.mutateAsync.mockReset();
  mutations.update.mutateAsync.mockReset();
  mutations.remove.mutateAsync.mockReset().mockResolvedValue({});
  mutations.toggleStatus.mutate.mockReset();
});

describe("UserTable", () => {
  it("renders user information and the pagination summary", () => {
    render(<UserTable />);

    expect(screen.getByRole("columnheader", { name: /Full Name/ })).toBeInTheDocument();
    expect(screen.getByText("Alice Example")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("LDAP")).toBeInTheDocument();
    expect(screen.getByText("Showing 1-10 of 11 users")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("updates search and cycles sort direction in the query params", () => {
    render(<UserTable />);

    fireEvent.change(screen.getByPlaceholderText("Search users"), {
      target: { value: "alice" },
    });
    expect(getLatestParams()).toMatchObject({ smartSearch: "alice", page: 0 });

    const nameSort = () => screen.getByRole("button", { name: /^Full Name/ });
    fireEvent.click(nameSort());
    expect(getLatestParams()).toMatchObject({ sortBy: "fullName", sortDir: "ASC", page: 0 });

    fireEvent.click(nameSort());
    expect(getLatestParams()).toMatchObject({ sortBy: "fullName", sortDir: "DESC", page: 0 });

    fireEvent.click(nameSort());
    expect(getLatestParams()).toMatchObject({ sortBy: undefined, sortDir: undefined, page: 0 });
  });

  it("changes page, toggles status, and opens the edit form", () => {
    render(<UserTable />);

    const pageLabel = screen.getByText("Page 1 of 2");
    const pagination = pageLabel.parentElement?.parentElement;
    expect(pagination).not.toBeNull();
    fireEvent.click(within(pagination as HTMLElement).getAllByRole("button")[1]);
    expect(getLatestParams()).toMatchObject({ page: 1 });

    const userRow = screen.getByRole("row", { name: /Alice Example/ });
    const actionButtons = within(userRow).getAllByRole("button");
    fireEvent.click(actionButtons[1]);
    expect(mutations.toggleStatus.mutate).toHaveBeenCalledWith("user-1");

    fireEvent.click(actionButtons[0]);
    expect(screen.getByTestId("user-form-dialog")).toHaveTextContent("alice");
  });

  it("opens the create form and deletes a user after confirmation", async () => {
    render(<UserTable />);

    fireEvent.click(screen.getByRole("button", { name: "Add User" }));
    expect(screen.getByTestId("user-form-dialog")).toHaveTextContent("Create user form");

    fireEvent.click(
      within(screen.getByRole("row", { name: /Alice Example/ })).getAllByRole("button")[2]
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Delete user?");
    expect(screen.getByRole("dialog")).toHaveTextContent("Alice Example");

    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));
    await waitFor(() => expect(mutations.remove.mutateAsync).toHaveBeenCalledWith("user-1"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders loading and empty states", () => {
    useUsersMock.mockReturnValueOnce({ ...queryState, isFetching: true });
    const view = render(<UserTable />);
    expect(screen.getByText("Loading users...")).toBeInTheDocument();

    useUsersMock.mockReturnValue({
      data: { data: { content: [], totalPages: 0, totalElements: 0 } },
      isFetching: false,
    });
    view.rerender(<UserTable />);
    expect(screen.getByText("No users found.")).toBeInTheDocument();
    expect(screen.getByText("Showing 0-0 of 0 users")).toBeInTheDocument();
  });
});
