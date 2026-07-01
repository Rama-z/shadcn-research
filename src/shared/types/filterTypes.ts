export type TFilterVariant = "checkbox" | "dropdown" | "radio";

export type TFilterOptions = Record<
  string,
  { label: string; options: readonly string[]; variant?: TFilterVariant }
>;

export type TFilters<T extends TFilterOptions> = {
  [K in keyof T]: T[K]["options"][number][];
};
