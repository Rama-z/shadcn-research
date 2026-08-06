import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthUser } from "@/lib/auth";
import { setStoredAuth } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import { useSidebarStore } from "@/store/sidebar-store";

const { useMatchRouteMock, useLogoutMutationMock, checkSessionMock } = vi.hoisted(() => ({
  useMatchRouteMock: vi.fn(),
  useLogoutMutationMock: vi.fn(),
  checkSessionMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useMatchRoute: useMatchRouteMock,
}));

vi.mock("@/features/auth/auth.hooks.ts", () => ({
  useLogoutMutation: useLogoutMutationMock,
}));

vi.mock("@/features/auth/auth.api", () => ({
  checkSession: checkSessionMock,
}));

import { Sidebar } from "./sidebar";

const allAccessUser: AuthUser = {
  username: "key-user",
  fullname: "Key User",
  role: "Key User",
  features: [],
  featureKeys: [],
  featureGroups: [],
};

const noAccessUser: AuthUser = {
  username: "limited-user",
  fullname: "Limited User",
  role: "USER",
  features: [],
  featureKeys: [],
  featureGroups: [],
};

const logoutMutation = { mutateAsync: vi.fn() };

beforeEach(() => {
  localStorage.clear();
  useSidebarStore.setState({ isOpen: true, isCollapsed: false });
  useAuthStore.getState().logout();
  useMatchRouteMock.mockReset().mockReturnValue(({ to }: { to: string }) => to === "/users");
  useLogoutMutationMock.mockReset().mockReturnValue(logoutMutation);
  logoutMutation.mutateAsync.mockReset().mockResolvedValue({});
  checkSessionMock.mockReset().mockResolvedValue(allAccessUser);
  setStoredAuth({ token: "token-1", refreshToken: "refresh-1", user: allAccessUser });
  useAuthStore.getState().login(allAccessUser);
});

describe("Sidebar", () => {
  it("renders permitted navigation, syncs the session, collapses, and logs out", async () => {
    const { container } = render(<Sidebar />);

    await waitFor(() => expect(checkSessionMock).toHaveBeenCalledOnce());
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Roles Management")).toBeInTheDocument();
    expect(screen.getByText("User Management")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();

    const collapseButton = container.querySelector("button.absolute");
    expect(collapseButton).not.toBeNull();
    fireEvent.click(collapseButton as HTMLButtonElement);
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();

    fireEvent.click(collapseButton as HTMLButtonElement);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    await waitFor(() =>
      expect(logoutMutation.mutateAsync).toHaveBeenCalledWith({ refreshToken: "refresh-1" })
    );
  });

  it("hides navigation items when the user has no features", async () => {
    useAuthStore.getState().login(noAccessUser);
    checkSessionMock.mockResolvedValue(noAccessUser);

    render(<Sidebar />);
    await waitFor(() => expect(checkSessionMock).toHaveBeenCalledOnce());

    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Roles Management")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });
});
