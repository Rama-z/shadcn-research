import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthUser } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";

const { useRouterStateMock } = vi.hoisted(() => ({
  useRouterStateMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useRouterState: useRouterStateMock,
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

beforeEach(() => {
  useRouterStateMock
    .mockReset()
    .mockImplementation(({ select }) => select({ location: { pathname: "/users" } }));
  useAuthStore.getState().logout();
  useAuthStore.getState().login(user);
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
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("falls back to a generic breadcrumb for unknown routes", () => {
    useRouterStateMock.mockImplementation(({ select }) =>
      select({ location: { pathname: "/not-found" } })
    );
    render(<Navbar />);

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Page");
  });
});
