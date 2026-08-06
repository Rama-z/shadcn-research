import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import MultiSelectDropdown from "./drop-checkbox";

describe("MultiSelectDropdown", () => {
  it("opens options and reports added and removed values", () => {
    const onChange = vi.fn();
    const options = [
      { label: "Alpha", value: "alpha" },
      { label: "Beta", value: "beta" },
    ];

    const view = render(
      <MultiSelectDropdown
        value={[]}
        options={options}
        placeholder="Choose modules"
        onChange={onChange}
        icons={<span>Filter</span>}
      />
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: /Choose modules/ }), {
      button: 0,
    });
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Alpha" }));
    expect(onChange).toHaveBeenCalledWith(["alpha"]);

    view.rerender(
      <MultiSelectDropdown
        value={["alpha"]}
        options={options}
        placeholder="Choose modules"
        onChange={onChange}
        icons={<span>Filter</span>}
      />
    );
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Alpha" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
