import { ArrowUpDown, ArrowDown, ArrowUp } from "lucide-react";

import { TSortDir } from "../types";

export function SortableHeader({
  label,
  sortKey,
  currentSort,
  onSort,
  sortable = true,
}: {
  label: string;
  sortKey: string;
  currentSort: { key: string; dir: TSortDir };
  onSort: (key: string) => void;
  sortable?: boolean;
}) {
  const isActive = currentSort.key === sortKey;

  const renderIcon = () => {
    if (!sortable) return <div className="w-3.5" />;
    if (isActive && currentSort.dir === "asc") {
      return <ArrowUp className="h-3.5 w-3.5 text-foreground" />;
    }
    if (isActive && currentSort.dir === "desc") {
      return <ArrowDown className="h-3.5 w-3.5 text-foreground" />;
    }
    return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  return (
    <button
      className="flex items-center gap-1 font-medium text-foreground transition-colors hover:text-foreground/80"
      onClick={() => sortable && onSort(sortKey)}
    >
      {label}
      {renderIcon()}
    </button>
  );
}
