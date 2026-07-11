import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog";
import SelectDropdown from "@/components/composite/select-dropdown";
import { cn } from "@/lib/utils";
import { Info, Link2, Plus } from "lucide-react";
import { useState } from "react";

const STEPS = [
  "Connector\nIdentity",
  "Database\nConnection",
  "Source Object\nScope",
  "CDC/\nSnapshot",
  "Kafka",
];

export function AddConnectorModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);

  // Reset step when modal opens/closes
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setTimeout(() => setStep(1), 300); // reset after animation
    }
    setOpen(isOpen);
  };

  const handleNext = () => setStep((p) => Math.min(5, p + 1));
  const handleBack = () => setStep((p) => Math.max(1, p - 1));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild className="mt-5">
        <Button variant={"outline"}>
          <Plus className="mr-2 h-4 w-4" />
          Create new
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>Add Connector</DialogTitle>
          <DialogDescription>
            Step {step} of 5: {STEPS[step - 1].replace("\n", " ")}
          </DialogDescription>
        </DialogHeader>

        {/* 5-Step Custom Stepper */}
        <div className="mt-2 mb-10 w-full py-4">
          <div className="relative flex w-full items-center justify-between">
            {/* Connecting line */}
            <div className="bg-muted absolute top-2.5 left-[10%] -z-10 h-[2px] w-[80%]" />

            {STEPS.map((label, index) => {
              const stepNumber = index + 1;
              const isActive = step === stepNumber;
              const isPast = step > stepNumber;

              return (
                <div key={label} className="relative flex w-1/5 flex-col items-center">
                  <div
                    className={cn(
                      "z-10 flex h-5 w-5 items-center justify-center rounded-full transition-colors",
                      isActive
                        ? "bg-background border-[2px] border-red-500" // Active: Red outline
                        : isPast
                          ? "bg-red-500" // Completed: solid red
                          : "bg-muted" // Inactive: solid gray
                    )}
                  />
                  <div
                    className={cn(
                      "absolute top-8 w-[120%] text-center text-xs leading-tight whitespace-pre-wrap",
                      isActive
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground opacity-50"
                    )}
                  >
                    {label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid min-h-[160px] gap-4 py-4">
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-left-4 space-y-4 duration-300">
              <div className="grid gap-2">
                <Label htmlFor="type">Database Type</Label>
                <SelectDropdown
                  options={[
                    { value: "postgres", label: "PostgreSQL" },
                    { value: "mysql", label: "MySQL" },
                    { value: "mariadb", label: "MariaDB" },
                    { value: "oracle", label: "Oracle" },
                    { value: "sqlserver", label: "SQL Server" },
                  ]}
                  value=""
                  onChange={(value) => console.log(value)}
                  placeholder="Select connector type"
                />
                {/* <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select connector type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="postgres">PostgreSQL</SelectItem>
                    <SelectItem value="mysql">MySQL</SelectItem>
                    <SelectItem value="oracle">Oracle</SelectItem>
                    <SelectItem value="mongodb">MongoDB</SelectItem>
                  </SelectContent>
                </Select> */}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="name">Connector Name</Label>
                <Input id="name" placeholder="e.g. postgres-flat-1" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="task-max">Task Max</Label>
                <Input id="task-max" type="number" placeholder="e.g. 1" min={1} max={20} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              {/* Connection Test Banner */}
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Link2 className="h-5 w-5 text-blue-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Database Connection Test</p>
                    <p className="text-xs text-muted-foreground">Run a connection test to ensure the database is reachable</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="shrink-0 text-xs">
                  Run Test
                </Button>
              </div>

              {/* Hostname */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-host" className="flex items-center gap-1">
                  Database Hostname <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-host" placeholder="e.g 172.16.2.10" />
              </div>

              {/* Port */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-port" className="flex items-center gap-1">
                  Database Port <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-port" placeholder="e.g 5432" type="number" />
              </div>

              {/* Username */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-user" className="flex items-center gap-1">
                  Database Username <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-user" placeholder="e.g cdc" />
              </div>

              {/* Password */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-pass" className="flex items-center gap-1">
                  Database Password <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-pass" type="password" placeholder="Input database password" />
              </div>

              {/* DB Name */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-name" className="flex items-center gap-1">
                  Database Name <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-name" placeholder="e.g postgres" />
              </div>

              {/* Task Max */}
              <div className="grid gap-1.5">
                <Label htmlFor="db-task-max" className="flex items-center gap-1">
                  Task Max
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="db-task-max" type="number" placeholder="e.g 1" min={1} />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              {/* Schema Include List */}
              <div className="grid gap-1.5">
                <Label htmlFor="schema-list" className="flex items-center gap-1">
                  Schema Include List <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="schema-list" placeholder="Choose schema include list" />
              </div>

              {/* Table Include List */}
              <div className="grid gap-1.5">
                <Label htmlFor="table-list" className="flex items-center gap-1">
                  Table Include List <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="table-list" placeholder="Choose table include list" />
              </div>

              {/* Snapshot Include Collection List */}
              <div className="grid gap-1.5">
                <Label htmlFor="snapshot-list" className="flex items-center gap-1">
                  Snapshot Include Collection List{" "}
                  <span className="text-muted-foreground font-normal">(optional)</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="snapshot-list" placeholder="e.g public.orders" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              {/* Snapshot Mode */}
              <div className="grid gap-1.5">
                <Label htmlFor="snapshot-mode" className="flex items-center gap-1">
                  Snapshot Mode <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Select>
                  <SelectTrigger id="snapshot-mode">
                    <SelectValue placeholder="Choose snapshot mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="initial">Initial</SelectItem>
                    <SelectItem value="always">Always</SelectItem>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="initial_only">Initial Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Slot Name */}
              <div className="grid gap-1.5">
                <Label htmlFor="slot-name" className="flex items-center gap-1">
                  Slot Name <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="slot-name" placeholder="e.g orders_slot" />
              </div>

              {/* Publication Name */}
              <div className="grid gap-1.5">
                <Label htmlFor="pub-name" className="flex items-center gap-1">
                  Publication Name <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input id="pub-name" placeholder="e.g orders_slot" />
              </div>

              {/* Plugin Name (optional) */}
              <div className="grid gap-1.5">
                <Label htmlFor="plugin-name" className="flex items-center gap-1">
                  Plugin Name{" "}
                  <span className="text-muted-foreground font-normal">(optional)</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Select>
                  <SelectTrigger id="plugin-name">
                    <SelectValue placeholder="Select an item" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pgoutput">pgoutput</SelectItem>
                    <SelectItem value="decoderbufs">decoderbufs</SelectItem>
                    <SelectItem value="wal2json">wal2json</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tombstones On Delete */}
              <div className="grid gap-2">
                <Label className="flex items-center gap-1">
                  Tombstones On Delete
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="tombstones" value="true" defaultChecked
                      className="h-4 w-4 accent-[hsl(var(--foreground))]" />
                    <span className="text-sm">True</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="tombstones" value="false"
                      className="h-4 w-4 accent-[hsl(var(--foreground))]" />
                    <span className="text-sm">False</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-right-4 space-y-4 duration-300">
              {/* Topic Prefix */}
              <div className="grid gap-1.5">
                <Label htmlFor="topic-prefix" className="flex items-center gap-1">
                  Topic Prefix <span className="text-red-500">*</span>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Select>
                  <SelectTrigger id="topic-prefix">
                    <SelectValue placeholder="Choose snapshot mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cdc">cdc</SelectItem>
                    <SelectItem value="debezium">debezium</SelectItem>
                    <SelectItem value="custom">custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Generated Topic Preview */}
              <div className="grid gap-1.5">
                <Label htmlFor="topic-preview" className="flex items-center gap-1">
                  Generated Topic Preview
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </Label>
                <Input
                  id="topic-preview"
                  defaultValue="orders_slot"
                  readOnly
                  className="bg-muted/50 text-muted-foreground cursor-not-allowed"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4 flex w-full justify-between sm:justify-between">
          <Button
            variant="outline"
            onClick={() => {
              if (step > 1) handleBack();
              else handleOpenChange(false);
            }}
          >
            {step > 1 ? "Back" : "Cancel"}
          </Button>
          <Button
            type="submit"
            onClick={() => {
              if (step < 5) handleNext();
              else handleOpenChange(false);
            }}
          >
            {step < 5 ? "Next Step" : "Create Connector"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
