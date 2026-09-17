export type CdcReadFailureKind = "forbidden" | "not-found" | "transient" | "contract";

export class CdcReadFailure extends Error {
  readonly kind: CdcReadFailureKind;

  constructor(kind: CdcReadFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CdcReadFailure";
    this.kind = kind;
  }
}
