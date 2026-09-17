import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ResetFormPopover } from "./reset-form-popover";

describe("ResetFormPopover", () => {
  it("asks for confirmation before clearing the form", () => {
    const onReset = vi.fn();
    render(<ResetFormPopover onReset={onReset} />);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("Reset form?")).toBeInTheDocument();
    expect(screen.getByText("All values you have entered will be cleared.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Reset form?")).not.toBeInTheDocument();
    expect(onReset).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset form" }));
    expect(onReset).toHaveBeenCalledOnce();
  });
});
