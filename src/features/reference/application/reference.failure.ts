export type ReferenceFailureKind = "forbidden" | "transient" | "contract";

export class ReferenceFailure extends Error {
  readonly kind: ReferenceFailureKind;

  constructor(kind: ReferenceFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ReferenceFailure";
    this.kind = kind;
  }
}
