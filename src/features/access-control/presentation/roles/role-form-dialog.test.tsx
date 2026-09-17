import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Role } from "../../domain/role";

const { useFeatureGroupsMock, useRoleFeatureGrantsMock, useRoleMutationsMock } = vi.hoisted(() => ({
  useFeatureGroupsMock: vi.fn(),
  useRoleFeatureGrantsMock: vi.fn(),
  useRoleMutationsMock: vi.fn(),
}));

vi.mock("./role.queries", () => ({
  useFeatureGroups: useFeatureGroupsMock,
  useRoleFeatureGrants: useRoleFeatureGrantsMock,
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

import { RoleFormDialog } from "./role-form-dialog";

const featureGroups = [
  {
    category: "Dashboard",
    features: [
      {
        id: 101,
        name: "View dashboard",
        description: "Read dashboard data",
        category: "Dashboard",
      },
      {
        id: 102,
        name: "Edit dashboard",
        description: "Change dashboard settings",
        category: "Dashboard",
      },
    ],
  },
];

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
};

beforeEach(() => {
  useFeatureGroupsMock.mockReset().mockReturnValue({
    data: featureGroups,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
  useRoleFeatureGrantsMock.mockReset().mockReturnValue({ data: [], isFetching: false });
  useRoleMutationsMock.mockReset().mockReturnValue(mutations);
  mutations.create.isPending = false;
  mutations.update.isPending = false;
  mutations.create.mutateAsync.mockReset().mockResolvedValue({});
  mutations.update.mutateAsync.mockReset().mockResolvedValue({});
});

describe("RoleFormDialog", () => {
  it("keeps save disabled until a name and feature are selected, then creates a role", async () => {
    const onOpenChange = vi.fn();
    render(<RoleFormDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Create Role" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save role" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Role name"), {
      target: { value: "  Dashboard Viewer  " },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "  Can view dashboard  " },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /View dashboard/ }));

    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save role" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => {
      expect(mutations.create.mutateAsync).toHaveBeenCalledWith({
        name: "Dashboard Viewer",
        description: "Can view dashboard",
        companyType: "tritronik",
        active: true,
        featureIds: [101],
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("hydrates granted features in edit mode and updates the role", async () => {
    const role: Role = {
      id: 7,
      name: "Dashboard Viewer",
      description: "Read-only access",
      assignedUsers: 0,
      featureCount: 1,
      active: false,
    };
    useRoleFeatureGrantsMock.mockReturnValue({
      data: [
        { featureId: 101, featureName: "View dashboard", granted: true },
        { featureId: 102, featureName: "Edit dashboard", granted: false },
      ],
      isFetching: false,
    });
    const onOpenChange = vi.fn();

    render(<RoleFormDialog open role={role} onOpenChange={onOpenChange} />);

    expect(screen.getByRole("heading", { name: "Edit Role" })).toBeInTheDocument();
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Active role/ })).not.toBeChecked();

    fireEvent.click(screen.getByRole("checkbox", { name: /Active role/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /View dashboard/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Edit dashboard/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => {
      expect(mutations.update.mutateAsync).toHaveBeenCalledWith({
        id: 7,
        command: {
          name: "Dashboard Viewer",
          description: "Read-only access",
          companyType: "tritronik",
          active: true,
          featureIds: [102],
        },
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("blocks saving while the backend Feature Catalog is unavailable and supports retry", () => {
    const refetch = vi.fn();
    useFeatureGroupsMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    });
    const onOpenChange = vi.fn();

    render(<RoleFormDialog open onOpenChange={onOpenChange} />);

    expect(
      screen.getByText("Feature Catalog unavailable. Saving is disabled.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save role" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
