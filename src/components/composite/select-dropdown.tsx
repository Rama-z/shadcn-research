import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = {
  label: string;
  value: string;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
};

type TSimpleDropdownProps = {
  value?: string;
  placeholder?: React.ReactNode;
  options: Option[];
  onChange?: (value: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  contentClassName?: string;
  itemClassName?: string;
  hideArrow?: boolean;
  triggerProps?: Omit<
    React.ComponentProps<typeof SelectTrigger>,
    "children" | "className" | "hideIcon"
  >;
};

export default function SelectDropdown({
  value,
  placeholder = "Select option",
  options,
  onChange,
  open,
  onOpenChange,
  className,
  contentClassName,
  itemClassName,
  hideArrow,
  triggerProps,
}: TSimpleDropdownProps) {
  return (
    <Select value={value} onValueChange={onChange} open={open} onOpenChange={onOpenChange}>
      <SelectTrigger className={className} hideIcon={hideArrow} {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent className={contentClassName ?? "bg-general-background"}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className={itemClassName}>
            <span className="flex w-full min-w-0 items-center gap-3">
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {option?.icon}
                <span className="truncate">{option.label}</span>
              </span>

              <span className="ml-auto flex shrink-0 items-center">{option.trailingIcon}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
