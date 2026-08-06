import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./IntegratedCam", () => ({
  IntegratedCam: () => <div data-testid="integrated-cam-view">Integrated Cam content</div>,
}));

vi.mock("./ConfigurationManagement", () => ({
  ConfigurationManagement: () => (
    <div data-testid="configuration-management-view">Configuration Management content</div>
  ),
}));

vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: () => <div data-testid="disabled-range-picker" />,
}));

vi.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));

import { ReferenceTable } from "./reference-table";

describe("ReferenceTable", () => {
  it("starts on Integrated Cam and switches to Configuration Management", () => {
    render(<ReferenceTable />);

    expect(screen.getByRole("heading", { name: "Reference" })).toBeInTheDocument();
    expect(screen.getByTestId("integrated-cam-view")).toBeInTheDocument();
    expect(screen.queryByTestId("configuration-management-view")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Configuration Management" }));

    expect(screen.getByTestId("configuration-management-view")).toBeInTheDocument();
    expect(screen.queryByTestId("integrated-cam-view")).not.toBeInTheDocument();
  });

  it("switches back to Integrated Cam without rendering a date control", () => {
    render(<ReferenceTable />);

    fireEvent.click(screen.getByRole("button", { name: "Configuration Management" }));
    fireEvent.click(screen.getByRole("button", { name: "Integrated Cam" }));

    expect(screen.getByTestId("integrated-cam-view")).toBeInTheDocument();
    expect(screen.getByTestId("disabled-range-picker")).toBeInTheDocument();
  });
});
