// "use client";

// import * as React from "react";
// import { CalendarIcon, Clock } from "lucide-react";
// import { format, setHours, setMinutes, setSeconds } from "date-fns";
// import { type DateRange } from "react-day-picker";

// import { cn } from "@/lib/utils";
// import { Button } from "@/components/ui/button";
// import { Calendar } from "@/components/atoms/calendar";
// import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
// import { Separator } from "@/components/ui/separator";

// // ─── Types ──────────────────────────────────────────
// export interface DateTimeRange {
//   from: Date;
//   to: Date;
// }

// export interface DateTimeRangePickerProps {
//   /** Current selected range */
//   value?: DateTimeRange;
//   /** Callback when range changes (fires on Apply) */
//   onChange?: (range: DateTimeRange) => void;
//   /** Additional class names for the trigger button */
//   className?: string;
//   /** Placeholder text when no range is selected */
//   placeholder?: string;
//   /** Number of months to display (default: 2) */
//   numberOfMonths?: number;
//   /** Alignment of the popover (default: "end") */
//   align?: "start" | "center" | "end";
//   /** Date display format (default: "MMM dd, yyyy - HH:mm:ss") */
//   displayFormat?: string;
// }

// // ─── Time Field ─────────────────────────────────────
// function TimeField({
//   value,
//   onChange,
//   label,
// }: {
//   value: Date;
//   onChange: (date: Date) => void;
//   label: string;
// }) {
//   const date = new Date(value);
//   const hours = date.getHours().toString().padStart(2, "0");
//   const minutes = date.getMinutes().toString().padStart(2, "0");
//   const seconds = date.getSeconds().toString().padStart(2, "0");

//   const update = (field: "hours" | "minutes" | "seconds", raw: string) => {
//     const num = parseInt(raw, 10);
//     if (isNaN(num)) return;

//     let next = new Date(value);
//     if (field === "hours" && num >= 0 && num <= 23) {
//       next = setHours(next, num);
//     } else if (field === "minutes" && num >= 0 && num <= 59) {
//       next = setMinutes(next, num);
//     } else if (field === "seconds" && num >= 0 && num <= 59) {
//       next = setSeconds(next, num);
//     } else {
//       return;
//     }
//     onChange(next);
//   };

//   return (
//     <div className="flex flex-col gap-1.5">
//       <span className="text-xs font-medium text-muted-foreground">{label}</span>
//       <div className="flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1.5">
//         <Clock className="mr-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
//         <input
//           type="text"
//           inputMode="numeric"
//           maxLength={2}
//           value={hours}
//           onChange={(e) => update("hours", e.target.value)}
//           className="w-6 bg-transparent text-center text-sm outline-hidden"
//           aria-label={`${label} hours`}
//         />
//         <span className="text-sm text-muted-foreground">:</span>
//         <input
//           type="text"
//           inputMode="numeric"
//           maxLength={2}
//           value={minutes}
//           onChange={(e) => update("minutes", e.target.value)}
//           className="w-6 bg-transparent text-center text-sm outline-hidden"
//           aria-label={`${label} minutes`}
//         />
//         <span className="text-sm text-muted-foreground">:</span>
//         <input
//           type="text"
//           inputMode="numeric"
//           maxLength={2}
//           value={seconds}
//           onChange={(e) => update("seconds", e.target.value)}
//           className="w-6 bg-transparent text-center text-sm outline-hidden"
//           aria-label={`${label} seconds`}
//         />
//       </div>
//     </div>
//   );
// }

// // ─── Main Component ─────────────────────────────────
// export function DateTimeRangePicker({
//   value,
//   onChange,
//   className,
//   placeholder = "Pick a date & time range",
//   numberOfMonths = 2,
//   align = "end",
//   displayFormat = "MMM dd, yyyy - HH:mm:ss",
// }: DateTimeRangePickerProps) {
//   const [open, setOpen] = React.useState(false);

//   // Internal calendar range state
//   const [calRange, setCalRange] = React.useState<DateRange | undefined>(
//     value ? { from: value.from, to: value.to } : undefined
//   );

//   // Internal time states
//   const [fromTime, setFromTime] = React.useState<Date>(value?.from ?? new Date());
//   const [toTime, setToTime] = React.useState<Date>(value?.to ?? new Date());

//   // Sync when external value changes
//   React.useEffect(() => {
//     if (value) {
//       setCalRange({ from: value.from, to: value.to });
//       setFromTime(value.from);
//       setToTime(value.to);
//     }
//   }, [value]);

//   // When calendar selection changes, preserve existing time parts
//   const handleCalendarSelect = (range: DateRange | undefined) => {
//     setCalRange(range);
//     if (range?.from) {
//       setFromTime((prev) => {
//         const d = new Date(range.from!);
//         d.setHours(prev.getHours(), prev.getMinutes(), prev.getSeconds());
//         return d;
//       });
//     }
//     if (range?.to) {
//       setToTime((prev) => {
//         const d = new Date(range.to!);
//         d.setHours(prev.getHours(), prev.getMinutes(), prev.getSeconds());
//         return d;
//       });
//     }
//   };

//   // Combine calendar date + time inputs
//   const getCombined = (calDate: Date | undefined, time: Date): Date => {
//     const d = new Date(calDate ?? time);
//     d.setHours(time.getHours(), time.getMinutes(), time.getSeconds());
//     return d;
//   };

//   // Apply → fire onChange with combined dates
//   const handleApply = () => {
//     if (calRange?.from && calRange?.to) {
//       onChange?.({
//         from: getCombined(calRange.from, fromTime),
//         to: getCombined(calRange.to, toTime),
//       });
//     }
//     setOpen(false);
//   };

//   // Display text
//   const formatDisplay = (d: Date) => format(d, displayFormat);

//   const displayText =
//     value?.from && value?.to
//       ? `${formatDisplay(value.from)}  →  ${formatDisplay(value.to)}`
//       : placeholder;

//   return (
//     <Popover open={open} onOpenChange={setOpen}>
//       <PopoverTrigger asChild>
//         <button
//           className={cn(
//             "inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-xs transition-colors hover:bg-muted/50",
//             className
//           )}
//         >
//           <CalendarIcon className="h-4 w-4 text-muted-foreground" />
//           {/* <span className="text-foreground">{displayText}</span> */}
//           {calRange?.from ? (
//             calRange?.to ? (
//               <>
//                 {format(fromTime, "LLL dd, y")} - {format(toTime, "LLL dd, y")}
//               </>
//             ) : (
//               format(fromTime, "LLL dd, y")
//             )
//           ) : (
//             <span>Pick a date</span>
//           )}
//         </button>
//       </PopoverTrigger>

//       <PopoverContent
//         className="w-auto rounded-lg border border-border bg-card p-0 shadow-lg"
//         align={align}
//       >
//         <div className="flex flex-col">
//           {/* ── Calendar ──────────────────────────────── */}
//           <div className="p-3">
//             <Calendar
//               mode="range"
//               defaultMonth={calRange?.from}
//               selected={calRange}
//               onSelect={handleCalendarSelect}
//               numberOfMonths={numberOfMonths}
//               classNames={{
//                 root: "w-fit bg-card",
//               }}
//               className="bg-card"
//             />
//           </div>

//           <Separator />

//           {/* ── Time inputs + Apply ───────────────────── */}
//           <div className="flex items-end gap-4 bg-card p-3">
//             <div className="flex-1">
//               <TimeField label="Start time" value={fromTime} onChange={setFromTime} />
//             </div>
//             <div className="flex-1">
//               <TimeField label="End time" value={toTime} onChange={setToTime} />
//             </div>
//             <Button size="sm" onClick={handleApply}>
//               Apply
//             </Button>
//           </div>
//         </div>
//       </PopoverContent>
//     </Popover>
//   );
// }
