import React, { useState } from "react";

import type { ResourceTableProps } from "@/types/resource-table";
import { useDebounce } from "@/shared";

export function ResourceTable<T extends { id: string }>(props: ResourceTableProps<T>) {
  // const { t } = useTranslation();
  const { onSearch } = props;

  const [searchValue] = useState("");
  const debouncedSearchValue = useDebounce(searchValue, 500);

  React.useEffect(() => {
    if (onSearch) {
      onSearch(debouncedSearchValue);
    }
  }, [debouncedSearchValue, onSearch]);

  return <></>;
}
