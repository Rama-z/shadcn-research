export interface ActivityLogEntry {
  readonly id: number;
  readonly username: string;
  readonly activity: string;
  readonly occurredAt: Date | null;
}
