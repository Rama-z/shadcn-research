export type TTableColumn<C> = {
  key: keyof C;
  label: string;
  className?: string;
};
