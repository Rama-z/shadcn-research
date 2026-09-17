export interface Page<T> {
  readonly items: readonly T[];
  readonly totalPages: number;
  readonly totalItems: number;
}
