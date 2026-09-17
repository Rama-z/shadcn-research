import { useState } from "react";

import type { TFilterOptions, TFilters } from "@/shared/types/filterTypes";
import { useSidebarStore } from "@/store/sidebar-store";

const useEstablishedTable = ({
  ...props
}: {
  filterOptions: TFilterOptions;
  emptyFilter: TFilters<TFilterOptions>;
  totalPages: number;
  currentPage: number;
}) => {
  const { isCollapsed } = useSidebarStore();

  const [tableOptionsOpen, setTableOptionsOpen] = useState(false);

  // Page buttons
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    if (props?.totalPages <= 5) {
      for (let i = 1; i <= props?.totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (props?.currentPage > 3) pages.push("ellipsis");
      for (
        let i = Math.max(2, props?.currentPage - 1);
        i <= Math.min(props?.totalPages - 1, props?.currentPage + 1);
        i++
      ) {
        pages.push(i);
      }
      if (props?.currentPage < props?.totalPages - 2) pages.push("ellipsis");
      pages.push(props?.totalPages);
    }
    return pages;
  };

  return {
    isCollapsed,
    getPageNumbers,
    tableOptionsOpen,
    setTableOptionsOpen,
  };
};

export default useEstablishedTable;
