import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DashboardCard from "./dashboard-card";

describe("DashboardCard", () => {
  it("renders the metric value, trend, and accessible icon label", () => {
    render(
      <DashboardCard
        title="Completeness Breach SLA"
        value={72}
        percentage={5}
        icon="/assets/completeness.svg"
        iconAlt="Completeness"
      />
    );

    expect(screen.getByText("Completeness Breach SLA")).toBeInTheDocument();
    expect(screen.getByText("72%")).toBeInTheDocument();
    expect(screen.getByText("5% from yesterday")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Completeness" })).toBeInTheDocument();
  });

  it("shows loading placeholders instead of metric content while loading", () => {
    const { container } = render(
      <DashboardCard
        title="Completeness Breach SLA"
        value={72}
        percentage={5}
        icon="/assets/completeness.svg"
        isLoading
      />
    );

    expect(screen.queryByText("Completeness Breach SLA")).not.toBeInTheDocument();
    expect(screen.queryByText("72%")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(4);
  });

  it("shows a green downward trend for a negative percentage", () => {
    const { container } = render(
      <DashboardCard
        title="Timeliness Breach SLA"
        value={18}
        percentage={-4}
        icon="/assets/timeliness.svg"
      />
    );

    expect(screen.getByText("-4% from yesterday")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveClass("text-green-500");
  });

  it("does not render a trend icon when the percentage is unchanged", () => {
    const { container } = render(
      <DashboardCard
        title="Validity Breach SLA"
        value={22}
        percentage={0}
        icon="/assets/validity.svg"
      />
    );

    expect(screen.getByText("0% from yesterday")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeInTheDocument();
  });
});
