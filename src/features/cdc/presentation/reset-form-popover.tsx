import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useState } from "react";

export function ResetFormPopover({ onReset }: { onReset: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" type="button">
          Reset
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="bg-general-background w-72 space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold">Reset form?</p>
          <p className="text-muted-foreground text-xs leading-5">
            All values you have entered will be cleared.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onReset();
              setOpen(false);
            }}
          >
            Reset form
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
