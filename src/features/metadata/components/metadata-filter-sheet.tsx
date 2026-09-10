import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_METADATA_FILTERS } from "@/shared/constant/filterContent";

// ─── Filter option definitions ──────────────────────
const FILTER_OPTIONS = {
  source: {
    label: "Source",
    options: ["All", "RAW File", "ICAM"],
  },
  type: {
    label: "Type",
    options: ["All", "String", "Int"],
  },
} as const;

// ─── Types ──────────────────────────────────────────
export type FilterKey = keyof typeof FILTER_OPTIONS;

export interface MetadataFilters {
  source: string[];
  type: string[];
}

interface MetadataFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: MetadataFilters;
  onApply: (filters: MetadataFilters) => void;
}

// ─── Component ──────────────────────────────────────
export function MetadataFilterSheet({
  open,
  onOpenChange,
  filters,
  onApply,
}: MetadataFilterSheetProps) {
  // Local draft state so changes aren't applied until user clicks "Apply"
  const [draft, setDraft] = useState<MetadataFilters>(filters);

  // Sync draft when the sheet opens
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) setDraft(filters);
      onOpenChange(nextOpen);
    },
    [filters, onOpenChange]
  );

  const selectValue = (key: FilterKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      [key]: value === "All" ? [] : [value],
    }));
  };

  const handleReset = () => {
    setDraft(EMPTY_METADATA_FILTERS);
  };

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const filterKeys = Object.keys(FILTER_OPTIONS) as FilterKey[];

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className="m-5 flex h-[calc(100vh-2.5rem)] flex-col rounded-lg p-0 sm:max-w-md"
        showCloseButton
      >
        {/* ── Header ─────────────────────────────────── */}
        <SheetHeader className="px-4 pt-4 pb-0">
          <SheetTitle className="text-base font-semibold">Filters</SheetTitle>
          <SheetDescription>Filter the data based on your preferences</SheetDescription>
        </SheetHeader>

        {/* ── Body ───────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-4">
            {filterKeys.map((key) => {
              const group = FILTER_OPTIONS[key];
              return (
                <div className="grid gap-2" key={key}>
                  <Label className="text-foreground text-sm font-medium" htmlFor={`filter-${key}`}>
                    {group.label}
                  </Label>
                  <Select
                    onValueChange={(value) => selectValue(key, value)}
                    value={draft[key][0] ?? "All"}
                  >
                    <SelectTrigger
                      aria-label={group.label}
                      className="bg-primary-background h-9"
                      id={`filter-${key}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-primary-background">
                      {group.options.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────── */}
        <SheetFooter className="flex-row justify-end gap-4 border-t px-4 py-4">
          <Button variant="outline" size="lg" onClick={handleReset}>
            Reset Filters
          </Button>
          <Button
            size="lg"
            className="bg-general-primary text-general-primary-foreground hover:bg-general-primary/90"
            onClick={handleApply}
          >
            Apply Filters
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
