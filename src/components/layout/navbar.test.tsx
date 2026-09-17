import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDynamicBreadcrumbStore } from "@/shared/presentation/dynamic-breadcrumb-store";
import { useThemeStore } from "@/store/theme-store";

const { useRouterStateMock, useAuthMock, logoutMock, navigateMock } = vi.hoisted(() => ({
  useRouterStateMock: vi.fn(),
  useAuthMock: vi.fn(),
  logoutMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useRouterState: useRouterStateMock,
  useNavigate: () => navigateMock,
}));

vi.mock("@/app/auth", () => ({
  useAuth: useAuthMock,
}));

import { Navbar } from "./navbar";

const user = {
  username: "alice",
  fullname: "Alice Example",
  role: "ADMIN",
  featureKeys: [],
};

beforeEach(() => {
  useRouterStateMock
    .mockReset()
    .mockImplementation(({ select }) => select({ location: { pathname: "/users" } }));
  useDynamicBreadcrumbStore.getState().clear();
  logoutMock.mockReset().mockResolvedValue(undefined);
  navigateMock.mockReset().mockResolvedValue(undefined);
  useAuthMock.mockReset().mockReturnValue({ principal: user, logout: logoutMock });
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
    expect(logoutMock).toHaveBeenCalledOnce();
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
    useDynamicBreadcrumbStore.getState().set("/metadata/624929", "Huawei 4G");

    render(<Navbar />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumb).toHaveTextContent("Data Management");
    expect(breadcrumb).toHaveTextContent("Metadata");
    expect(breadcrumb).toHaveTextContent("Huawei 4G");
    expect(breadcrumb).not.toHaveTextContent("Page");
  });
});
