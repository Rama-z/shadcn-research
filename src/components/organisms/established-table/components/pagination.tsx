import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { TPaginationProps } from "../types";

export function Pagination({
  rowsPerPage,
  setRowsPerPage,
  setCurrentPage,
  currentPage,
  getPageNumbers,
  totalPages,
  totalData,
}: TPaginationProps) {
  const startEntry = totalData === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalData);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
      {/* Rows per page */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-foreground">
          Showing {startEntry} to {endEntry} of {totalData} entries
        </span>
        <Select
          value={String(rowsPerPage)}
          onValueChange={(val) => {
            setRowsPerPage(Number(val));
            setCurrentPage(1);
          }}
        >
          <SelectTrigger className="h-8 w-[70px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-background">
            {[5, 10, 20, 50].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Page navigation */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
        >
          Previous
        </Button>

        {getPageNumbers().map((page, idx) =>
          page === "ellipsis" ? (
            <Button key={`e-${idx}`} variant="ghost" size="sm" disabled>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              key={`${page}-${idx}`}
              variant={page === currentPage ? "outline-solid" : "ghost"}
              size="sm"
              onClick={() => setCurrentPage(page)}
              className={page === currentPage ? "shadow-2xs border-border" : ""}
            >
              {page}
            </Button>
          )
        )}

        <Button
          variant="ghost"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
