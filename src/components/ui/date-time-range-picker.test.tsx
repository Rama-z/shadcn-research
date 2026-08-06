import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type MockCalendarProps = {
  onSelect?: (range: { from: Date; to: Date }) => void;
};

vi.mock("@/components/atoms/calendar", () => ({
  Calendar: ({ onSelect }: MockCalendarProps) => (
    <button
      type="button"
      onClick={() =>
        onSelect?.({
          from: new Date(2026, 0, 10),
          to: new Date(2026, 0, 15),
        })
      }
    >
      Select calendar range
    </button>
  ),
}));

import { DateTimeRangePicker } from "./date-time-range-picker";
import { useThemeStore } from "@/store/theme-store";

const date = (day: number, hour = 0, minute = 0, second = 0) =>
  new Date(2026, 0, day, hour, minute, second);

describe("DateTimeRangePicker", () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme("dark");
  });

  it("combines a calendar range with edited times", () => {
    const onChange = vi.fn();

    render(
      <DateTimeRangePicker
        value={{ from: date(20, 8, 10, 11), to: date(24, 9, 20, 21) }}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));
    expect(document.querySelector(".bg-black")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select calendar range" }));
    const startHours = screen.getByRole("textbox", { name: "Start time hours" });
    fireEvent.change(startHours, { target: { value: "99" } });
    expect(startHours).toHaveValue("08");
    fireEvent.change(startHours, { target: { value: "7" } });
    fireEvent.change(screen.getByRole("textbox", { name: "End time minutes" }), {
      target: { value: "25" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "End time seconds" }), {
      target: { value: "40" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onChange).toHaveBeenCalledWith({
      from: date(10, 7, 10, 11),
      to: date(15, 9, 25, 40),
    });
  });

  it("uses the light theme and does not apply an incomplete range", () => {
    useThemeStore.getState().setTheme("light");
    const onChange = vi.fn();

    render(<DateTimeRangePicker onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));

    expect(document.querySelector(".bg-white")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
  });
});
