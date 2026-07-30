"use client";

import * as React from "react";
import { type DateRange } from "react-day-picker";
import { CalendarIcon } from "lucide-react";
import {
  format,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  addWeeks,
  addMonths,
  addYears,
  subDays,
} from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/atoms/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// Hoisted outside component — never recreated on re-render
const pad = (n: number) => String(n).padStart(2, "0");

// ─── Presets ────────────────────────────────────────
export type DateRangePreset = { label: string; getRange: () => { from: Date; to: Date } };

const EMPTY_PRESETS: DateRangePreset[] = [];

const atCurrentTime = (date: Date, currentTime: Date) => {
  const result = new Date(date);
  result.setHours(
    currentTime.getHours(),
    currentTime.getMinutes(),
    currentTime.getSeconds(),
    currentTime.getMilliseconds()
  );
  return result;
};

const PRESETS: DateRangePreset[] = [
  {
    label: "Today",
    getRange: () => {
      const now = new Date();
      return { from: startOfDay(now), to: now };
    },
  },
  {
    label: "Yesterday",
    getRange: () => {
      const now = new Date();
      const d = subDays(now, 1);
      return { from: startOfDay(d), to: atCurrentTime(d, now) };
    },
  },
  {
    label: "This Week",
    getRange: () => {
      const now = new Date();
      return { from: startOfWeek(now, { weekStartsOn: 1 }), to: now };
    },
  },
  {
    label: "Next Week",
    getRange: () => {
      const now = new Date();
      const n = addWeeks(now, 1);
      return {
        from: startOfWeek(n, { weekStartsOn: 1 }),
        to: atCurrentTime(endOfWeek(n, { weekStartsOn: 1 }), now),
      };
    },
  },
  {
    label: "Previous Week",
    getRange: () => {
      const now = new Date();
      const n = addWeeks(now, -1);
      return {
        from: startOfWeek(n, { weekStartsOn: 1 }),
        to: atCurrentTime(endOfWeek(n, { weekStartsOn: 1 }), now),
      };
    },
  },
  {
    label: "This Month",
    getRange: () => {
      const now = new Date();
      return { from: startOfMonth(now), to: now };
    },
  },
  {
    label: "Next Month",
    getRange: () => {
      const now = new Date();
      const n = addMonths(now, 1);
      return { from: startOfMonth(n), to: atCurrentTime(endOfMonth(n), now) };
    },
  },
  {
    label: "Previous Month",
    getRange: () => {
      const now = new Date();
      const n = addMonths(now, -1);
      return { from: startOfMonth(n), to: atCurrentTime(endOfMonth(n), now) };
    },
  },
  {
    label: "This Year",
    getRange: () => {
      const now = new Date();
      return { from: startOfYear(now), to: now };
    },
  },
  {
    label: "Next Year",
    getRange: () => {
      const now = new Date();
      const n = addYears(now, 1);
      return { from: startOfYear(n), to: atCurrentTime(endOfYear(n), now) };
    },
  },
  {
    label: "Previous Year",
    getRange: () => {
      const now = new Date();
      const n = addYears(now, -1);
      return { from: startOfYear(n), to: atCurrentTime(endOfYear(n), now) };
    },
  },
  {
    label: "Last 7 Days",
    getRange: () => {
      const now = new Date();
      return { from: startOfDay(subDays(now, 6)), to: now };
    },
  },
  {
    label: "Last 14 Days",
    getRange: () => {
      const now = new Date();
      return { from: startOfDay(subDays(now, 13)), to: now };
    },
  },
  {
    label: "Last 30 Days",
    getRange: () => {
      const now = new Date();
      return { from: startOfDay(subDays(now, 29)), to: now };
    },
  },
  {
    label: "Last 90 Days",
    getRange: () => {
      const now = new Date();
      return { from: startOfDay(subDays(now, 89)), to: now };
    },
  },
];

// ─── Time Input ─────────────────────────────────────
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
      <span className="text-muted-foreground text-xs font-medium">{label}</span>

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

const combineDateAndTime = (date: Date, time: Date) => {
  const combined = new Date(date);
  combined.setHours(time.getHours(), time.getMinutes(), time.getSeconds());
  return combined;
};

// ─── Main component ─────────────────────────────────
export function RangePickers({
  value,
  onChange,
  className,
  enable = true,
  maxDurationMs,
  maxDate,
  additionalPresets = EMPTY_PRESETS,
}: {
  enable?: boolean;
  value?: DateTimeRange;
  onChange?: (range: DateTimeRange) => void;
  className?: string;
  maxDurationMs?: number;
  maxDate?: Date;
  additionalPresets?: DateRangePreset[];
}) {
  const [open, setOpen] = React.useState(false);
  const [activePreset, setActivePreset] = React.useState<string | null>(null);

  // Internal date range (calendar part only)
  const [calRange, setCalRange] = React.useState<DateRange | undefined>(
    value ? { from: value.from, to: value.to } : undefined
  );

  // Internal time state
  const [fromTime, setFromTime] = React.useState<Date>(
    value?.from ?? new Date(2026, 0, 20, 20, 0, 0)
  );

  const [toTime, setToTime] = React.useState<Date>(value?.to ?? new Date(2026, 0, 24, 20, 0, 0));

  const maximumDate = React.useMemo(() => (maxDate ? endOfDay(maxDate) : undefined), [maxDate]);

  const limitEndTime = React.useCallback(
    (from: Date, to: Date) => {
      if (!maxDurationMs || to.getTime() - from.getTime() <= maxDurationMs) return to;
      return new Date(from.getTime() + maxDurationMs);
    },
    [maxDurationMs]
  );

  const availablePresets = React.useMemo(
    () =>
      [...additionalPresets, ...PRESETS].filter((preset) => {
        const range = preset.getRange();
        const isWithinDuration =
          !maxDurationMs || range.to.getTime() - range.from.getTime() <= maxDurationMs;
        const isWithinMaximumDate = !maximumDate || range.to.getTime() <= maximumDate.getTime();

        return isWithinDuration && isWithinMaximumDate;
      }),
    [additionalPresets, maxDurationMs, maximumDate]
  );

  // Sync external value changes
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
    setActivePreset(null); // deselect preset when user picks manually

    if (range?.from && range?.to) {
      const from = combineDateAndTime(range.from, fromTime);
      const to = combineDateAndTime(range.to, toTime);
      const limitedFrom =
        maxDurationMs && to.getTime() - from.getTime() > maxDurationMs
          ? new Date(to.getTime() - maxDurationMs)
          : from;

      setCalRange({ from: limitedFrom, to: range.to });
      setFromTime(limitedFrom);
      setToTime(to);
      return;
    }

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

  const handleCalendarDayClick = (date: Date) => {
    if (!maxDurationMs || !calRange?.from || !calRange.to) return;

    const selectedDate = combineDateAndTime(date, fromTime);
    setCalRange({ from: selectedDate, to: undefined });
    setFromTime(selectedDate);
    setToTime(selectedDate);
    setActivePreset(null);
  };

  // Apply a preset
  const handlePreset = (preset: DateRangePreset) => {
    const { from, to } = preset.getRange();
    const limitedTo = limitEndTime(from, to);
    setCalRange({ from, to: limitedTo });
    setFromTime(from);
    setToTime(limitedTo);
    setActivePreset(preset.label);
  };

  // Combine date + time
  const getCombinedFrom = (): Date => combineDateAndTime(calRange?.from ?? fromTime, fromTime);

  const getCombinedTo = (): Date => combineDateAndTime(calRange?.to ?? toTime, toTime);

  const handleFromTimeChange = (time: Date) => {
    const from = combineDateAndTime(calRange?.from ?? time, time);
    const limitedTo = limitEndTime(from, getCombinedTo());

    setFromTime(time);
    if (limitedTo.getTime() !== getCombinedTo().getTime()) {
      setCalRange((current) => (current?.from ? { from: current.from, to: limitedTo } : current));
      setToTime(limitedTo);
    }
  };

  const handleToTimeChange = (time: Date) => {
    const to = combineDateAndTime(calRange?.to ?? time, time);
    const limitedTo = limitEndTime(getCombinedFrom(), to);

    setToTime(limitedTo);
    if (limitedTo.getTime() !== to.getTime()) {
      setCalRange((current) => (current?.from ? { from: current.from, to: limitedTo } : current));
    }
  };

  // Apply button
  const handleApply = () => {
    if (calRange?.from && calRange?.to) {
      const from = getCombinedFrom();
      const to = limitEndTime(from, getCombinedTo());
      onChange?.({ from, to });
    }
    setOpen(false);
  };

  function onOpenChange(e: boolean) {
    if (enable) setOpen(e);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "border-border bg-card hover:bg-muted/50 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm shadow-2xs transition-colors",
            className
          )}
        >
          <CalendarIcon className="text-muted-foreground h-4 w-4" />
          {format(fromTime, "LLL dd, y")} - {format(toTime, "LLL dd, y")}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="bg-card-card max-h-[var(--radix-popover-content-available-height)] w-auto overflow-y-auto overscroll-contain p-0"
        align="end"
        collisionPadding={16}
      >
        <div className="flex">
          {/* ── Preset sidebar ── */}
          <div className="bg-general-background flex w-40 flex-col overflow-y-auto border-r py-2">
            {availablePresets.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handlePreset(preset)}
                className={cn(
                  "hover:bg-muted px-4 py-1.5 text-left text-sm transition-colors",
                  activePreset === preset.label
                    ? "bg-unofficial-primary-hover font-medium text-white"
                    : "text-foreground/80"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* ── Calendar + time ── */}
          <div className="flex flex-col">
            <Calendar
              mode="range"
              defaultMonth={calRange?.from}
              selected={calRange}
              onSelect={handleCalendarSelect}
              onDayClick={handleCalendarDayClick}
              disabled={maximumDate ? { after: maximumDate } : undefined}
              numberOfMonths={2}
            />

            <div
              className={cn(
                "bg-card-card sticky bottom-0 z-10 flex items-end justify-between gap-4 border-t p-3"
              )}
            >
              <div className="flex flex-col gap-1">
                <TimeInput label="Start time" value={fromTime} onChange={handleFromTimeChange} />
                <TimeInput label="End time" value={toTime} onChange={handleToTimeChange} />
              </div>
              <Button size="sm" onClick={handleApply} className="bg-general-primary ml-auto">
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
