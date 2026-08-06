import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DashboardBanner from "./dashboard-banner";

const dailySummary = {
  completeness: { percentage: 12, delta: 3 },
  timeliness: { percentage: 24, delta: -2 },
  validity: { percentage: 36, delta: 0 },
};

describe("DashboardBanner", () => {
  it("renders all daily metrics and refreshes from the update button", () => {
    const onRefresh = vi.fn();

    render(
      <DashboardBanner
        dailySummary={dailySummary}
        lastUpdated="23 April 2026, 20:30"
        isRefreshing
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByRole("heading", { name: "👋 Welcome!" })).toBeInTheDocument();
    expect(screen.getByText("Completeness Breach SLA")).toBeInTheDocument();
    expect(screen.getByText("12%")).toBeInTheDocument();
    expect(screen.getByText("3% from yesterday")).toBeInTheDocument();
    expect(screen.getByText("Timeliness Breach SLA")).toBeInTheDocument();
    expect(screen.getByText("-2% from yesterday")).toBeInTheDocument();
    expect(screen.getByText("Validity Breach SLA")).toBeInTheDocument();
    expect(screen.getByText("0% from yesterday")).toBeInTheDocument();

    const refreshButton = screen.getByRole("button", {
      name: "Last Update on 23 April 2026, 20:30",
    });
    expect(refreshButton.querySelector("svg")).toHaveClass("animate-spin");

    fireEvent.click(refreshButton);
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it("renders loading placeholders and default metric values without a summary", () => {
    const { container } = render(
      <DashboardBanner lastUpdated="-" isRefreshing={false} isLoading onRefresh={vi.fn()} />
    );

    expect(screen.getByText("Last Update on -")).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(12);
    expect(container.querySelector("svg")).not.toHaveClass("animate-spin");
  });
});
