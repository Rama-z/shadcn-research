import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSidebarStore } from "@/store/sidebar-store";

vi.mock("./sidebar", () => ({ Sidebar: () => <aside data-testid="sidebar" /> }));
vi.mock("./navbar", () => ({ Navbar: () => <header data-testid="navbar" /> }));
vi.mock("@tanstack/react-router", () => ({ Outlet: () => <div>Outlet content</div> }));

import { DashboardLayout } from "./dashboard-layout";

afterEach(() => {
  useSidebarStore.setState({ isCollapsed: false });
});

describe("DashboardLayout", () => {
  it("renders navigation, navbar, and routed content with expanded spacing", () => {
    useSidebarStore.setState({ isCollapsed: false });
    render(<DashboardLayout />);

    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("navbar")).toBeInTheDocument();
    expect(screen.getByText("Outlet content")).toBeInTheDocument();
    expect(screen.getByText("Outlet content").closest("main")).toHaveClass("p-6");
  });

  it("uses the collapsed layout offset", () => {
    useSidebarStore.setState({ isCollapsed: true });
    render(<DashboardLayout />);

    const content = screen.getByText("Outlet content").closest("main")
      ?.parentElement?.parentElement;
    expect(content).toHaveClass("ml-[68px]");
  });
});
