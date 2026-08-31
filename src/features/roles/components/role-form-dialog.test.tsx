import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RoleDto } from "@/features/access-control/access-control.types";

const { useGroupedFeaturesMock, useRoleFeaturesMock, useRoleMutationsMock } = vi.hoisted(() => ({
  useGroupedFeaturesMock: vi.fn(),
  useRoleFeaturesMock: vi.fn(),
  useRoleMutationsMock: vi.fn(),
}));

vi.mock("@/features/access-control/access-control.hooks", () => ({
  useGroupedFeatures: useGroupedFeaturesMock,
  useRoleFeatures: useRoleFeaturesMock,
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
      { id: 101, featureName: "View dashboard", description: "Read dashboard data" },
      { id: 102, featureName: "Edit dashboard", description: "Change dashboard settings" },
    ],
  },
];

const mutations = {
  create: { isPending: false, mutateAsync: vi.fn() },
  update: { isPending: false, mutateAsync: vi.fn() },
};

beforeEach(() => {
  useGroupedFeaturesMock.mockReset().mockReturnValue({
    data: { data: featureGroups },
    isLoading: false,
  });
  useRoleFeaturesMock.mockReset().mockReturnValue({ data: { data: [] }, isFetching: false });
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
        isActive: true,
        featuresId: [101],
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("hydrates granted features in edit mode and updates the role", async () => {
    const role: RoleDto = {
      id: 7,
      name: "Dashboard Viewer",
      description: "Read-only access",
      status: false,
    };
    useRoleFeaturesMock.mockReturnValue({
      data: {
        data: [
          {
            Dashboard: [
              { featureId: "101", featureName: "View dashboard", isGranted: true },
              { featureId: "102", featureName: "Edit dashboard", isGranted: false },
            ],
          },
        ],
      },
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
        payload: {
          name: "Dashboard Viewer",
          description: "Read-only access",
          companyType: "tritronik",
          isActive: true,
          featuresId: [102],
        },
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("uses local features while remote features load and supports cancel", () => {
    useGroupedFeaturesMock.mockReturnValue({ data: { data: [] }, isLoading: true });
    const onOpenChange = vi.fn();

    render(<RoleFormDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByText("Loading feature access...")).toBeInTheDocument();
    expect(screen.getByText("Features")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps local project features available and submits Metadata when the backend returns other features", async () => {
    const onOpenChange = vi.fn();

    render(<RoleFormDialog open onOpenChange={onOpenChange} />);

    const metadataCheckbox = screen.getByRole("checkbox", { name: /Read Metadata/ });
    expect(metadataCheckbox).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Create Metadata/ })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Update Metadata/ })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Delete Metadata/ })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Role name"), {
      target: { value: "Metadata Viewer" },
    });
    fireEvent.click(metadataCheckbox);
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() => {
      expect(mutations.create.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ featuresId: [22] })
      );
    });
  });
});
