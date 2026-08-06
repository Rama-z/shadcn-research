import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: ({
    value,
    onChange,
  }: {
    value: { from: Date; to: Date };
    onChange: (value: { from: Date; to: Date }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          from: new Date(value.from.getTime() + 60_000),
          to: new Date(value.to.getTime() + 120_000),
        })
      }
    >
      Change range
    </button>
  ),
}));

import PageLayout from "./page-layout";

describe("PageLayout", () => {
  it("renders tabs, date range, and delegates state changes", () => {
    const setDateRange = vi.fn();
    const setActiveTab = vi.fn();
    const setCurrentPage = vi.fn();

    render(
      <PageLayout
        id="quality"
        title="Data Quality"
        dateRange={{ from: 1_000, to: 2_000 }}
        tabs={[
          { key: "all", label: "All" },
          { key: "errors", label: "Errors" },
        ]}
        activeTab="all"
        setActiveTab={setActiveTab}
        setDateRange={setDateRange}
        tableProps={{ setCurrentPage } as never}
      >
        <div>Table content</div>
      </PageLayout>
    );

    expect(screen.getByRole("heading", { name: "Data Quality" })).toBeInTheDocument();
    expect(screen.getByText("Table content")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Errors" }));
    fireEvent.click(screen.getByRole("button", { name: "Change range" }));

    expect(setActiveTab).toHaveBeenCalledWith("errors");
    expect(setCurrentPage).toHaveBeenCalledWith(1);
    expect(setDateRange).toHaveBeenCalledWith({ from: 61_000, to: 122_000 });
  });

  it("can hide the date range control", () => {
    render(
      <PageLayout
        id="quality"
        title="Data Quality"
        dateRange={{ from: 1_000, to: 2_000 }}
        setDateRange={vi.fn()}
        tableProps={{ setCurrentPage: vi.fn() } as never}
        showDateRange={false}
      >
        Content
      </PageLayout>
    );

    expect(screen.queryByRole("button", { name: "Change range" })).not.toBeInTheDocument();
  });
});
