"use client";

import * as React from "react";
import { type DateRange } from "react-day-picker";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/atoms/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { useThemeStore } from "@/store/theme-store";

// Hoisted outside component — never recreated on re-render
const pad = (n: number) => String(n).padStart(2, "0");

// ─── Time Input ─────────────────────────────────────
// Uses <input type="number"> instead of Select dropdowns to avoid rendering
// 144 SelectItem nodes per TimeInput (288 total) when the popover opens.

function TimeInput({
  value,
  onChange,
  label,
}: {
  value: Date;
  onChange: (date: Date) => void;
  label: string;
}) {
  const updateTime = (type: "hour" | "minute" | "second", raw: string) => {
    const d = new Date(value);
    const num = Math.max(0, Math.min(type === "hour" ? 23 : 59, Number(raw)));
    if (type === "hour") d.setHours(num);
    if (type === "minute") d.setMinutes(num);
    if (type === "second") d.setSeconds(num);
    onChange(d);
  };

  const inputCls =
    "w-[52px] rounded-md border border-input bg-background px-2 py-1 text-center text-sm tabular-nums focus:outline-hidden focus:ring-2 focus:ring-ring";

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>

      <div className="flex items-center gap-1">
        <input
          type="number"
          min={0}
          max={23}
          className={inputCls}
          value={pad(value.getHours())}
          onChange={(e) => updateTime("hour", e.target.value)}
        />
        <span className="text-muted-foreground">:</span>
        <input
          type="number"
          min={0}
          max={59}
          className={inputCls}
          value={pad(value.getMinutes())}
          onChange={(e) => updateTime("minute", e.target.value)}
        />
        <span className="text-muted-foreground">:</span>
        <input
          type="number"
          min={0}
          max={59}
          className={inputCls}
          value={pad(value.getSeconds())}
          onChange={(e) => updateTime("second", e.target.value)}
        />
      </div>
    </div>
  );
}

// ─── DateTimeRange type ─────────────────────────────
export interface DateTimeRange {
  from: Date;
  to: Date;
}

// ─── Main component ─────────────────────────────────
export function RangePickers({
  value,
  onChange,
  className,
}: {
  value?: DateTimeRange;
  onChange?: (range: DateTimeRange) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const { theme } = useThemeStore();

  // Internal date range (calendar part only)
  const [calRange, setCalRange] = React.useState<DateRange | undefined>(
    value ? { from: value.from, to: value.to } : undefined
  );

  // Internal time state
  const [fromTime, setFromTime] = React.useState<Date>(
    value?.from ?? new Date(2026, 0, 20, 20, 0, 0)
  );

  const [toTime, setToTime] = React.useState<Date>(value?.to ?? new Date(2026, 0, 24, 20, 0, 0));

  // Sync external value changes: store the previous prop in state and compare
  // during render. React re-renders immediately when setState is called during
  // render (discarding the current pass), so the browser never sees a stale frame.
  // This is the pattern recommended by the React docs for adjusting state when a
  // prop changes — it avoids both useEffect cascades and ref-during-render errors.
  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value) {
      setCalRange({ from: value.from, to: value.to });
      setFromTime(value.from);
      setToTime(value.to);
    }
  }

  // When calendar selection changes, update time states
  const handleCalendarSelect = (range: DateRange | undefined) => {
    setCalRange(range);
    if (range?.from) {
      setFromTime((prev) => {
        const d = new Date(range.from!);
        d.setHours(prev.getHours(), prev.getMinutes(), prev.getSeconds());
        return d;
      });
    }
    if (range?.to) {
      setToTime((prev) => {
        const d = new Date(range.to!);
        d.setHours(prev.getHours(), prev.getMinutes(), prev.getSeconds());
        return d;
      });
    }
  };

  // Combine date + time
  const getCombinedFrom = (): Date => {
    const d = new Date(calRange?.from ?? fromTime);
    d.setHours(fromTime.getHours(), fromTime.getMinutes(), fromTime.getSeconds());
    return d;
  };

  const getCombinedTo = (): Date => {
    const d = new Date(calRange?.to ?? toTime);
    d.setHours(toTime.getHours(), toTime.getMinutes(), toTime.getSeconds());
    return d;
  };

  // Apply button
  const handleApply = () => {
    if (calRange?.from && calRange?.to) {
      onChange?.({ from: getCombinedFrom(), to: getCombinedTo() });
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "shadow-2xs inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-muted/50",
            className
          )}
        >
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          {format(fromTime, "LLL dd, y")} - {format(toTime, "LLL dd, y")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <div className="flex flex-col">
          {/* Calendar */}
          <Calendar
            mode="range"
            defaultMonth={calRange?.from}
            selected={calRange}
            onSelect={handleCalendarSelect}
            numberOfMonths={2}
          />

          <Separator />

          {/* Time selectors */}
          <div
            className={cn(
              "flex items-end justify-between gap-4 p-3",
              theme === "dark" ? "bg-black" : "bg-white"
            )}
          >
            <div className="flex flex-col gap-1">
              <TimeInput label="Start time" value={fromTime} onChange={setFromTime} />
              <TimeInput label="End time" value={toTime} onChange={setToTime} />
            </div>
            <Button size="sm" onClick={handleApply} className="ml-auto">
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
