export type AccessControlFailureKind =
  "validation" | "conflict" | "forbidden" | "not-found" | "transient" | "contract";

export class AccessControlFailure extends Error {
  constructor(
    readonly kind: AccessControlFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "AccessControlFailure";
  }
}
