import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserDto } from "@/features/access-control/access-control.types";

const { useRolesMock, useUserMutationsMock } = vi.hoisted(() => ({
  useRolesMock: vi.fn(),
  useUserMutationsMock: vi.fn(),
}));

vi.mock("@/features/access-control/access-control.hooks", () => ({
  useRoles: useRolesMock,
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

vi.mock("@/components/ui/select", () => {
  type SelectContextValue = {
    value?: string;
    onValueChange?: (value: string) => void;
  };
  const SelectContext = React.createContext<SelectContextValue>({});

  function Select({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange?: (value: string) => void;
    children?: ReactNode;
  }) {
    return (
      <SelectContext.Provider value={{ value, onValueChange }}>
        <div data-testid="select">{children}</div>
      </SelectContext.Provider>
    );
  }

  function SelectTrigger({ children }: { children?: ReactNode }) {
    return (
      <button type="button" role="combobox">
        {children}
      </button>
    );
  }

  function SelectValue({ placeholder }: { placeholder?: ReactNode }) {
    const { value } = React.useContext(SelectContext);
    return <span>{value || placeholder}</span>;
  }

  function SelectContent({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }

  function SelectItem({ value, children }: { value: string; children?: ReactNode }) {
    const { onValueChange } = React.useContext(SelectContext);
    return (
      <button type="button" role="option" onClick={() => onValueChange?.(value)}>
        {children}
      </button>
    );
  }

  return { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
});

import { UserFormDialog } from "./user-form-dialog";

const roles = [
  { id: 3, name: "Platform Admin", description: "Manage everything" },
  { id: 4, name: "Read Only", description: "Can view data" },
];

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
};

beforeEach(() => {
  useRolesMock.mockReset().mockReturnValue({
    data: { data: { content: roles } },
    isFetching: false,
  });
  useUserMutationsMock.mockReset().mockReturnValue(mutations);
  mutations.create.isPending = false;
  mutations.update.isPending = false;
  mutations.create.mutateAsync.mockReset().mockResolvedValue({});
  mutations.update.mutateAsync.mockReset().mockResolvedValue({});
});

describe("UserFormDialog", () => {
  it("creates an LDAP user with trimmed optional profile fields", async () => {
    const onOpenChange = vi.fn();
    render(<UserFormDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Create User" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save user" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "  Alice Example  " },
    });
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "  alice  " },
    });
    fireEvent.click(screen.getByRole("option", { name: "Platform Admin" }));
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " alice@example.com " },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: " 08123456789 " },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save user" }));

    await waitFor(() => {
      expect(mutations.create.mutateAsync).toHaveBeenCalledWith({
        fullName: "Alice Example",
        username: "alice",
        password: undefined,
        role: 3,
        email: "alice@example.com",
        phone: "08123456789",
        loginMethod: "LDAP",
        organization: undefined,
        department: undefined,
        position: undefined,
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("requires a valid password for a new local user and toggles password visibility", async () => {
    const onOpenChange = vi.fn();
    render(<UserFormDialog open onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("option", { name: "LOCAL" }));
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Local User" } });
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "local-user" } });
    fireEvent.click(screen.getByRole("option", { name: "Read Only" }));
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "short" } });

    expect(screen.getByRole("button", { name: "Save user" })).toBeDisabled();
    expect(screen.getByText(/8 to 16 characters/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Secure1!" } });
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Save user" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Save user" }));

    await waitFor(() => {
      expect(mutations.create.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Local User",
          username: "local-user",
          password: "Secure1!",
          role: 4,
          loginMethod: "LOCAL",
        })
      );
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("filters roles and allows an edit without changing the existing local password", async () => {
    const user: UserDto = {
      id: "user-1",
      fullName: "Alice Example",
      username: "alice",
      role: "Read Only",
      loginMethod: "LOCAL",
      email: "old@example.com",
    };
    const onOpenChange = vi.fn();

    render(<UserFormDialog open user={user} onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Edit User" })).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save user" })).toBeEnabled();

    fireEvent.change(screen.getByPlaceholderText("Search role"), { target: { value: "read" } });
    expect(screen.queryByRole("option", { name: "Platform Admin" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Read Only" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: " new@example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Save user" }));

    await waitFor(() => {
      expect(mutations.update.mutateAsync).toHaveBeenCalledWith({
        id: "user-1",
        payload: {
          fullName: "Alice Example",
          username: "alice",
          password: undefined,
          role: 4,
          email: "new@example.com",
          phone: undefined,
          loginMethod: "LOCAL",
          organization: undefined,
          department: undefined,
          position: undefined,
        },
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the empty role state and supports cancel", () => {
    useRolesMock.mockReturnValue({ data: { data: { content: [] } }, isFetching: false });
    const onOpenChange = vi.fn();

    render(<UserFormDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByText("No roles found")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save user" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
