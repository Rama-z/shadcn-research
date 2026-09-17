import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./integrated-cam", () => ({
  IntegratedCam: () => <div data-testid="integrated">Integrated CAM</div>,
}));
vi.mock("./configuration-management", () => ({
  ConfigurationManagement: () => (
    <div data-testid="configuration">Configuration Management content</div>
  ),
}));
vi.mock("@/components/composite/range-picker", () => ({
  RangePickers: () => <div data-testid="disabled-range-picker" />,
}));
vi.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));

import ReferencePage from "./reference-page";

describe("ReferencePage", () => {
  it("switches between its two presentation subareas", () => {
    render(<ReferencePage />);
    expect(screen.getByTestId("integrated")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Configuration Management" }));
    expect(screen.getByTestId("configuration")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Integrated Cam" }));
    expect(screen.getByTestId("integrated")).toBeInTheDocument();
  });
});
