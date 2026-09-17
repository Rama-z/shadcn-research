import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSidebarStore } from "@/store/sidebar-store";

const { useMatchRouteMock, useAuthMock, logoutMock, navigateMock } = vi.hoisted(() => ({
  useMatchRouteMock: vi.fn(),
  useAuthMock: vi.fn(),
  logoutMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useMatchRoute: useMatchRouteMock,
  useNavigate: () => navigateMock,
}));

vi.mock("@/app/auth", () => ({
  useAuth: useAuthMock,
}));

import { Sidebar } from "./sidebar";

const allAccessUser = {
  username: "key-user",
  fullname: "Key User",
  role: "Key User",
  featureKeys: [],
};

const noAccessUser = {
  username: "limited-user",
  fullname: "Limited User",
  role: "USER",
  featureKeys: [],
};

beforeEach(() => {
  useSidebarStore.setState({ isOpen: true, isCollapsed: false });
  useMatchRouteMock.mockReset().mockReturnValue(({ to }: { to: string }) => to === "/users");
  logoutMock.mockReset().mockResolvedValue(undefined);
  navigateMock.mockReset().mockResolvedValue(undefined);
  useAuthMock.mockReset().mockReturnValue({
    principal: allAccessUser,
    hasFeature: () => true,
    logout: logoutMock,
  });
});

describe("Sidebar", () => {
  it("renders permitted navigation, collapses, and logs out", async () => {
    const { container } = render(<Sidebar />);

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
    await waitFor(() => expect(logoutMock).toHaveBeenCalledOnce());
    expect(navigateMock).toHaveBeenCalledWith({ to: "/login", replace: true });
  });

  it("hides navigation items when the user has no features", () => {
    useAuthMock.mockReturnValue({
      principal: noAccessUser,
      hasFeature: () => false,
      logout: logoutMock,
    });

    render(<Sidebar />);

    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Roles Management")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });
});
