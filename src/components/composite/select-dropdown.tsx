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
};

type SimpleDropdownProps = {
  value?: string;
  placeholder?: string;
  options: Option[];
  onChange?: (value: string) => void;
  className?: string;
};

export default function SelectDropdown({
  value,
  placeholder = "Select option",
  options,
  onChange,
  className,
}: SimpleDropdownProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent className="bg-general-background">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
