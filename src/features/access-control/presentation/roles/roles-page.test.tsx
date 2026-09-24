import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { hasFeature, listRoles } = vi.hoisted(() => ({
  hasFeature: vi.fn(),
  listRoles: vi.fn(),
}));

vi.mock("@/app/auth", () => ({
  useAuth: () => ({ hasFeature }),
}));

vi.mock("../../composition", () => ({
  roleRepository: {
    listRoles,
    listRoleFeatureGrants: vi.fn(),
    createRole: vi.fn(),
    updateRole: vi.fn(),
    deleteRole: vi.fn(),
    toggleRoleStatus: vi.fn(),
  },
  featureCatalogRepository: { listFeatureGroups: vi.fn() },
}));

import { RolesPage } from "./roles-page";

describe("RolesPage", () => {
  beforeEach(() => {
    hasFeature.mockReset().mockImplementation((key: string) => key === "READ_ROLE");
    listRoles.mockReset().mockResolvedValue({
      items: [
        {
          id: 7,
          name: "Read Only",
          description: "Can inspect roles",
          assignedUsers: 2,
          featureCount: 1,
          active: true,
        },
      ],
      totalPages: 1,
      totalItems: 1,
    });
  });

  it("shows Role data but no mutation actions to a read-only principal", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RolesPage />
      </QueryClientProvider>
    );

    expect(await screen.findByText("Read Only")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Role" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit role" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Toggle role status" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete role" })).not.toBeInTheDocument();
  });
});
