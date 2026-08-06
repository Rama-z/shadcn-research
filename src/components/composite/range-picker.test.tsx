import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MockCalendarProps = {
  onSelect?: (range: { from: Date; to: Date }) => void;
  onDayClick?: (date: Date) => void;
};

vi.mock("@/components/atoms/calendar", () => ({
  Calendar: ({ onSelect, onDayClick }: MockCalendarProps) => (
    <div data-testid="mock-calendar">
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
      <button type="button" onClick={() => onDayClick?.(new Date(2026, 0, 12))}>
        Select calendar day
      </button>
    </div>
  ),
}));

import { RangePickers } from "./range-picker";

const date = (day: number, hour = 0, minute = 0, second = 0) =>
  new Date(2026, 0, day, hour, minute, second);

const baseValue = {
  from: date(20, 10, 11, 12),
  to: date(24, 13, 14, 15),
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(date(30, 12, 34, 56));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("RangePickers", () => {
  it("applies a preset and edited start/end times", () => {
    const onChange = vi.fn();

    render(
      <RangePickers
        value={baseValue}
        onChange={onChange}
        additionalPresets={[
          {
            label: "Release window",
            getRange: () => ({ from: date(1, 10, 11, 12), to: date(1, 13, 14, 15) }),
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));
    expect(screen.getByRole("button", { name: "Release window" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Release window" }));
    fireEvent.click(screen.getByRole("button", { name: "Select calendar range" }));
    const timeInputs = screen.getAllByRole("spinbutton");
    fireEvent.change(timeInputs[0], { target: { value: "8" } });
    fireEvent.change(timeInputs[5], { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onChange).toHaveBeenCalledOnce();
    const applied = onChange.mock.calls[0][0];
    expect(applied.from).toEqual(date(10, 8, 11, 12));
    expect(applied.to).toEqual(date(15, 13, 14, 30));
  });

  it("filters presets and limits a selected range by duration", () => {
    const onChange = vi.fn();
    const oneHour = 60 * 60 * 1000;

    render(
      <RangePickers
        value={baseValue}
        onChange={onChange}
        maxDurationMs={oneHour}
        maxDate={date(3)}
        additionalPresets={[
          {
            label: "Allowed",
            getRange: () => ({ from: date(1, 8), to: date(1, 9) }),
          },
          {
            label: "Too long",
            getRange: () => ({ from: date(1, 8), to: date(1, 11) }),
          },
          {
            label: "Too late",
            getRange: () => ({ from: date(4, 8), to: date(4, 9) }),
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));
    expect(screen.getByRole("button", { name: "Allowed" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Too long" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Too late" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select calendar range" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    const applied = onChange.mock.calls[0][0];
    expect(applied.from).toEqual(date(15, 12, 14, 15));
    expect(applied.to).toEqual(date(15, 13, 14, 15));
  });

  it("does not open when disabled and starts a new range from a day click", () => {
    const onChange = vi.fn();
    const view = render(<RangePickers enable={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();

    view.rerender(
      <RangePickers value={baseValue} maxDurationMs={60 * 60 * 1000} onChange={onChange} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Jan 20, 2026 - Jan 24, 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "Select calendar day" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
