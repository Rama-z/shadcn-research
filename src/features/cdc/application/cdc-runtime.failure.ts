export type CdcRuntimeFailureKind = "forbidden" | "not-found" | "transient" | "contract";

export class CdcRuntimeFailure extends Error {
  readonly kind: CdcRuntimeFailureKind;

  constructor(kind: CdcRuntimeFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CdcRuntimeFailure";
    this.kind = kind;
  }
}
