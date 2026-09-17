export type DashboardFailureKind = "forbidden" | "transient" | "contract";

export class DashboardFailure extends Error {
  constructor(
    readonly kind: DashboardFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "DashboardFailure";
  }
}
