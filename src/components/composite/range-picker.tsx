"use client";

import * as React from "react";
import { type DateRange } from "react-day-picker";
import { CalendarIcon, Clock } from "lucide-react";
import { format, setHours, setMinutes, setSeconds } from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/atoms/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { useThemeStore } from "@/store/theme-store";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const { theme } = useThemeStore();
  const updateTime = (type: "hour" | "minute" | "second", val: string) => {
    const d = new Date(value);
    const num = Number(val);

    if (type === "hour") d.setHours(num);
    if (type === "minute") d.setMinutes(num);
    if (type === "second") d.setSeconds(num);

    onChange(d);
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>

      <div className="flex items-center gap-2">
        <Select value={pad(value.getHours())} onValueChange={(val) => updateTime("hour", val)}>
          <SelectTrigger className="w-[72px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className={cn("max-h-[200px]", theme === "dark" ? "bg-black" : "bg-white")}>
            {Array.from({ length: 24 }).map((_, i) => (
              <SelectItem key={i} value={pad(i)}>
                {pad(i)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={pad(value.getMinutes())} onValueChange={(val) => updateTime("minute", val)}>
          <SelectTrigger className="w-[72px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className={cn("max-h-[200px]", theme === "dark" ? "bg-black" : "bg-white")}>
            {Array.from({ length: 60 }).map((_, i) => (
              <SelectItem key={i} value={pad(i)}>
                {pad(i)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={pad(value.getSeconds())} onValueChange={(val) => updateTime("second", val)}>
          <SelectTrigger className="w-[72px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className={cn("max-h-[200px]", theme === "dark" ? "bg-black" : "bg-white")}>
            {Array.from({ length: 60 }).map((_, i) => (
              <SelectItem key={i} value={pad(i)}>
                {pad(i)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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

  // Sync external value changes
  React.useEffect(() => {
    if (value) {
      setCalRange({ from: value.from, to: value.to });
      setFromTime(value.from);
      setToTime(value.to);
    }
  }, [value]);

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
            "shadow-xs inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-muted/50",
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
