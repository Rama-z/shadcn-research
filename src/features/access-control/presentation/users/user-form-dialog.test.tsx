import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserAccount } from "../../domain/user-account";

const { useAssignableRolesMock, useUserAccountMutationsMock } = vi.hoisted(() => ({
  useAssignableRolesMock: vi.fn(),
  useUserAccountMutationsMock: vi.fn(),
}));

vi.mock("./user-account.queries", () => ({ useAssignableRoles: useAssignableRolesMock }));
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
vi.mock("@/components/ui/select", () => {
  const Context = React.createContext<{ value?: string; choose?: (value: string) => void }>({});
  const Select = ({
    value,
    onValueChange: choose,
    children,
  }: {
    value?: string;
    onValueChange?: (value: string) => void;
    children?: ReactNode;
  }) => (
    <Context.Provider value={{ value, choose }}>
      <div>{children}</div>
    </Context.Provider>
  );
  const SelectValue = ({ placeholder }: { placeholder?: ReactNode }) => {
    const { value } = React.useContext(Context);
    return <span>{value || placeholder}</span>;
  };
  const SelectItem = ({ value, children }: { value: string; children?: ReactNode }) => {
    const { choose } = React.useContext(Context);
    return (
      <button type="button" role="option" onClick={() => choose?.(value)}>
        {children}
      </button>
    );
  };
  return {
    Select,
    SelectContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
    SelectItem,
    SelectTrigger: ({ children }: { children?: ReactNode }) => (
      <button type="button" role="combobox">
        {children}
      </button>
    ),
    SelectValue,
  };
});

import { UserFormDialog } from "./user-form-dialog";

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
};

beforeEach(() => {
  useAssignableRolesMock.mockReset().mockReturnValue({
    data: {
      items: [
        { id: 3, name: "Platform Admin", assignedUsers: 0, featureCount: 1, active: true },
        { id: 4, name: "Read Only", assignedUsers: 0, featureCount: 1, active: true },
      ],
    },
  });
  useUserAccountMutationsMock.mockReset().mockReturnValue(mutations);
  mutations.create.mutateAsync.mockReset().mockResolvedValue(undefined);
  mutations.update.mutateAsync.mockReset().mockResolvedValue(undefined);
});

describe("UserFormDialog", () => {
  it("creates an LDAP account using the Application command", async () => {
    render(<UserFormDialog open onOpenChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: " Alice " } });
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: " alice " } });
    fireEvent.click(screen.getByRole("option", { name: "Platform Admin" }));
    fireEvent.click(screen.getByRole("button", { name: "Save user" }));

    await waitFor(() =>
      expect(mutations.create.mutateAsync).toHaveBeenCalledWith({
        fullName: "Alice",
        username: "alice",
        password: undefined,
        roleId: 3,
        email: undefined,
        phone: undefined,
        loginMethod: "LDAP",
        organization: undefined,
        department: undefined,
        position: undefined,
      })
    );
  });

  it("requires a valid password for a new LOCAL account", () => {
    render(<UserFormDialog open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("option", { name: "LOCAL" }));
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Local User" } });
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "local-user" } });
    fireEvent.click(screen.getByRole("option", { name: "Read Only" }));
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "short" } });
    expect(screen.getByRole("button", { name: "Save user" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Secure1!" } });
    expect(screen.getByRole("button", { name: "Save user" })).toBeEnabled();
  });

  it("updates a LOCAL account without requiring a replacement password", async () => {
    const user: UserAccount = {
      id: "user-1",
      fullName: "Alice",
      username: "alice",
      roleName: "Read Only",
      loginMethod: "LOCAL",
    };
    render(<UserFormDialog open user={user} onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Save user" }));
    await waitFor(() =>
      expect(mutations.update.mutateAsync).toHaveBeenCalledWith({
        id: "user-1",
        command: expect.objectContaining({ roleId: 4, password: undefined, loginMethod: "LOCAL" }),
      })
    );
  });
});
