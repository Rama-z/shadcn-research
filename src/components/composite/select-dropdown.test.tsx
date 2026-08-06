import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SelectDropdown from "./select-dropdown";

describe("SelectDropdown", () => {
  it("renders custom option content and emits the selected value", () => {
    const onChange = vi.fn();

    render(
      <SelectDropdown
        value="alpha"
        placeholder="Select module"
        options={[
          { label: "Alpha", value: "alpha", icon: <span>Icon</span> },
          { label: "Beta", value: "beta", trailingIcon: <span>New</span> },
        ]}
        onChange={onChange}
        hideArrow
      />
    );

    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Alpha");
    expect(trigger.querySelector('[data-slot="select-trigger"] svg')).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole("option", { name: /BetaNew/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: /BetaNew/ }));
    expect(onChange).toHaveBeenCalledWith("beta");
  });
});
