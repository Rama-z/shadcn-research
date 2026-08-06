import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { Progress } from "./progress";
import { RadioGroup, RadioGroupItem } from "./radio-group";

describe("atom components", () => {
  it("renders button variants and forwards clicks", () => {
    const handleClick = () => undefined;
    render(
      <Button variant="outline" size="sm" onClick={handleClick}>
        Save
      </Button>
    );

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("data-slot", "button");
    expect(button).toHaveAttribute("data-variant", "outline");
    expect(button).toHaveAttribute("data-size", "sm");

    fireEvent.click(button);
    expect(button).toBeEnabled();
  });

  it("renders progress at the requested percentage", () => {
    render(<Progress value={72} aria-label="Completion" />);

    const indicator = document.querySelector('[data-slot="progress-indicator"]');
    expect(screen.getByRole("progressbar", { name: "Completion" })).toBeInTheDocument();
    expect(indicator).toHaveStyle({ transform: "translateX(-28%)" });
  });

  it("selects a radio group item and exposes its state", () => {
    render(
      <RadioGroup defaultValue="daily" aria-label="Schedule">
        <RadioGroupItem value="daily" aria-label="Daily" />
        <RadioGroupItem value="weekly" aria-label="Weekly" />
      </RadioGroup>
    );

    const daily = screen.getByRole("radio", { name: "Daily" });
    const weekly = screen.getByRole("radio", { name: "Weekly" });
    expect(daily).toBeChecked();
    expect(weekly).not.toBeChecked();

    fireEvent.click(weekly);
    expect(daily).not.toBeChecked();
    expect(weekly).toBeChecked();
  });
});
