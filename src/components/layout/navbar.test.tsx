import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthUser } from "@/lib/auth";
import { setStoredAuth } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import { useMetadataBreadcrumbStore } from "@/store/metadata-breadcrumb-store";
import { useThemeStore } from "@/store/theme-store";

const { useRouterStateMock, useLogoutMutationMock } = vi.hoisted(() => ({
  useRouterStateMock: vi.fn(),
  useLogoutMutationMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useRouterState: useRouterStateMock,
}));

vi.mock("@/features/auth/auth.hooks", () => ({
  useLogoutMutation: useLogoutMutationMock,
}));

import { Navbar } from "./navbar";

const user: AuthUser = {
  username: "alice",
  fullname: "Alice Example",
  role: "ADMIN",
  features: [],
  featureKeys: [],
  featureGroups: [],
};

const logoutMutation = { mutate: vi.fn() };

beforeEach(() => {
  useRouterStateMock
    .mockReset()
    .mockImplementation(({ select }) => select({ location: { pathname: "/users" } }));
  useAuthStore.getState().logout();
  useAuthStore.getState().login(user);
  useMetadataBreadcrumbStore.getState().clearBreadcrumb();
  setStoredAuth({ token: "access-token", refreshToken: "refresh-token", user });
  useLogoutMutationMock.mockReset().mockReturnValue(logoutMutation);
  logoutMutation.mutate.mockReset();
  useThemeStore.getState().setTheme("light");
});

describe("Navbar", () => {
  it("renders the current breadcrumb, toggles theme, and handles the user menu", () => {
    render(<Navbar />);

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "User Management"
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Users");

    const headerButtons = screen.getAllByRole("button");
    fireEvent.click(headerButtons[0]);
    expect(useThemeStore.getState().theme).toBe("dark");

    fireEvent.pointerDown(headerButtons[1], { button: 0 });
    expect(screen.getByText("Alice Example")).toBeInTheDocument();
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");

    fireEvent.click(screen.getByRole("menuitem", { name: "Log out" }));
    expect(logoutMutation.mutate).toHaveBeenCalledWith({ refreshToken: "refresh-token" });
  });

  it("falls back to a generic breadcrumb for unknown routes", () => {
    useRouterStateMock.mockImplementation(({ select }) =>
      select({ location: { pathname: "/not-found" } })
    );
    render(<Navbar />);

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Page");
  });

  it("renders the API-backed label for a metadata detail route", () => {
    useRouterStateMock.mockImplementation(({ select }) =>
      select({ location: { pathname: "/metadata/624929" } })
    );
    useMetadataBreadcrumbStore.getState().setBreadcrumb("624929", "Huawei 4G");

    render(<Navbar />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumb).toHaveTextContent("Data Management");
    expect(breadcrumb).toHaveTextContent("Metadata");
    expect(breadcrumb).toHaveTextContent("Huawei 4G");
    expect(breadcrumb).not.toHaveTextContent("Page");
  });
});
