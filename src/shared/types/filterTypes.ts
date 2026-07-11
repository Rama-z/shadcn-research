type TFilterVariant = "checkbox" | "dropdown" | "radio";

export type TFilterOptions = Record<
  string,
  {
    label: string;
    options: readonly string[];
    optionsValue?: readonly string[];
    variant?: TFilterVariant;
    multiple?: boolean;
    showBadge?: boolean;
    searchValue?: string;
    searchPlaceholder?: string;
    isLoading?: boolean;
    isFetchingMore?: boolean;
    hasMore?: boolean;
    onSearch?: (value: string) => void;
    onLoadMore?: () => void;
  }
>;

export type TFilters<T extends TFilterOptions> = {
  [K in keyof T]: T[K]["options"][number][];
};
