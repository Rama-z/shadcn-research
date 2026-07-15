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
import { Separator } from "@/components/ui/separator";

// Hoisted outside component — never recreated on re-render
const pad = (n: number) => String(n).padStart(2, "0");

// ─── Presets ────────────────────────────────────────
type Preset = { label: string; getRange: () => { from: Date; to: Date } };

const PRESETS: Preset[] = [
  { label: "Today", getRange: () => ({ from: startOfDay(new Date()), to: endOfDay(new Date()) }) },
  {
    label: "Yesterday",
    getRange: () => {
      const d = subDays(new Date(), 1);
      return { from: startOfDay(d), to: endOfDay(d) };
    },
  },
  {
    label: "This Week",
    getRange: () => ({
      from: startOfWeek(new Date(), { weekStartsOn: 1 }),
      to: endOfWeek(new Date(), { weekStartsOn: 1 }),
    }),
  },
  {
    label: "Next Week",
    getRange: () => {
      const n = addWeeks(new Date(), 1);
      return { from: startOfWeek(n, { weekStartsOn: 1 }), to: endOfWeek(n, { weekStartsOn: 1 }) };
    },
  },
  {
    label: "Previous Week",
    getRange: () => {
      const n = addWeeks(new Date(), -1);
      return { from: startOfWeek(n, { weekStartsOn: 1 }), to: endOfWeek(n, { weekStartsOn: 1 }) };
    },
  },
  {
    label: "This Month",
    getRange: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }),
  },
  {
    label: "Next Month",
    getRange: () => {
      const n = addMonths(new Date(), 1);
      return { from: startOfMonth(n), to: endOfMonth(n) };
    },
  },
  {
    label: "Previous Month",
    getRange: () => {
      const n = addMonths(new Date(), -1);
      return { from: startOfMonth(n), to: endOfMonth(n) };
    },
  },
  {
    label: "This Year",
    getRange: () => ({ from: startOfYear(new Date()), to: endOfYear(new Date()) }),
  },
  {
    label: "Next Year",
    getRange: () => {
      const n = addYears(new Date(), 1);
      return { from: startOfYear(n), to: endOfYear(n) };
    },
  },
  {
    label: "Previous Year",
    getRange: () => {
      const n = addYears(new Date(), -1);
      return { from: startOfYear(n), to: endOfYear(n) };
    },
  },
  {
    label: "Last 7 Days",
    getRange: () => ({ from: startOfDay(subDays(new Date(), 6)), to: endOfDay(new Date()) }),
  },
  {
    label: "Last 14 Days",
    getRange: () => ({ from: startOfDay(subDays(new Date(), 13)), to: endOfDay(new Date()) }),
  },
  {
    label: "Last 30 Days",
    getRange: () => ({ from: startOfDay(subDays(new Date(), 29)), to: endOfDay(new Date()) }),
  },
  {
    label: "Last 90 Days",
    getRange: () => ({ from: startOfDay(subDays(new Date(), 89)), to: endOfDay(new Date()) }),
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

// ─── Main component ─────────────────────────────────
export function RangePickers({
  value,
  onChange,
  className,
  enable = true,
}: {
  enable?: boolean;
  value?: DateTimeRange;
  onChange?: (range: DateTimeRange) => void;
  className?: string;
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
    setCalRange(range);
    setActivePreset(null); // deselect preset when user picks manually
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

  // Apply a preset
  const handlePreset = (preset: Preset) => {
    const { from, to } = preset.getRange();
    setCalRange({ from, to });
    setFromTime(from);
    setToTime(to);
    setActivePreset(preset.label);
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
      <PopoverContent className="bg-card-card w-auto p-0" align="end">
        <div className="flex">
          {/* ── Preset sidebar ── */}
          <div className="bg-general-background flex w-40 flex-col overflow-y-auto border-r py-2">
            {PRESETS.map((preset) => (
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
              numberOfMonths={2}
            />

            <Separator />

            <div className={cn("bg-card-card flex items-end justify-between gap-4 p-3")}>
              <div className="flex flex-col gap-1">
                <TimeInput label="Start time" value={fromTime} onChange={setFromTime} />
                <TimeInput label="End time" value={toTime} onChange={setToTime} />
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
