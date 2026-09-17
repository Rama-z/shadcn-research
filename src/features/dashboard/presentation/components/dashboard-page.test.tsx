import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { useDashboardPageMock } = vi.hoisted(() => ({
  useDashboardPageMock: vi.fn(),
}));

vi.mock("../dashboard.hooks", () => ({
  useDashboardPage: useDashboardPageMock,
}));

vi.mock("./dashboard-banner", () => ({
  default: ({ lastUpdated, onRefresh }: { lastUpdated: string; onRefresh: () => void }) => (
    <button type="button" data-testid="dashboard-banner" onClick={onRefresh}>
      {lastUpdated}
    </button>
  ),
}));

vi.mock("./dashboard-chart", () => ({
  default: () => <div data-testid="dashboard-chart">Chart</div>,
}));

import DashboardPage from "./dashboard-page";

describe("DashboardPage", () => {
  it("passes the dashboard view model to the banner and chart", () => {
    const onRefresh = vi.fn();
    useDashboardPageMock.mockReturnValue({
      dailySummary: undefined,
      lastUpdated: "23 April 2026, 20:30",
      isLoading: false,
      isRefreshing: false,
      onRefresh,
      chart: {},
    });

    render(<DashboardPage />);

    expect(screen.getByTestId("dashboard-banner")).toHaveTextContent("23 April 2026, 20:30");
    expect(screen.getByTestId("dashboard-chart")).toBeInTheDocument();

    screen.getByTestId("dashboard-banner").click();
    expect(onRefresh).toHaveBeenCalledOnce();
  });
});
