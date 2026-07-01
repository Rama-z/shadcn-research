import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Option = {
  label: string;
  value: string;
};

type MultiSelectDropdownProps = {
  value: string[];
  options: Option[];
  placeholder?: string;
  onChange: (value: string[]) => void;
  className?: string;
  icons: React.ReactNode;
};

export default function MultiSelectDropdown({
  value,
  options,
  placeholder = "Pilih opsi",
  onChange,
  className,
  icons,
}: MultiSelectDropdownProps) {
  const toggleValue = (selectedValue: string) => {
    if (value.includes(selectedValue)) {
      onChange(value.filter((item) => item !== selectedValue));
    } else {
      onChange([...value, selectedValue]);
    }
  };

  // const selectedLabels = options
  //   .filter((option) => value.includes(option.value))
  //   .map((option) => option.label);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={className}>
          {icons}

          <span className="truncate">
            {/* {selectedLabels.length > 0 ? selectedLabels.join(", ") : placeholder} */}
            {placeholder}
          </span>
          <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56 bg-general-background">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={value.includes(option.value)}
            onCheckedChange={() => toggleValue(option.value)}
            onSelect={(e) => e.preventDefault()}
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
