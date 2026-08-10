import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Calendar } from "./calendar";

describe("dialog and calendar atoms", () => {
  it("opens and closes a dialog through its primitives", () => {
    render(
      <Dialog>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Confirmation</DialogTitle>
          <DialogDescription>Confirm this action</DialogDescription>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open dialog" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Confirmation");
    const closeButton = screen.getByRole("dialog").querySelector('[data-slot="dialog-close"]')!;
    expect(closeButton).toHaveClass("cursor-pointer");
    fireEvent.click(closeButton);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders a date grid and forwards day selections", () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        mode="single"
        month={new Date(2026, 0, 1)}
        onSelect={onSelect}
        aria-label="Calendar"
      />
    );

    expect(screen.getByRole("grid", { name: "January 2026" })).toBeInTheDocument();
    const day = screen.getByRole("button", { name: /January 15th, 2026/ });
    fireEvent.click(day);
    expect(onSelect).toHaveBeenCalled();
  });
});
