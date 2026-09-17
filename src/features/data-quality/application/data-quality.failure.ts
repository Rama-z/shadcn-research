export type DataQualityFailureKind = "forbidden" | "transient" | "contract";

export class DataQualityFailure extends Error {
  constructor(
    readonly kind: DataQualityFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "DataQualityFailure";
  }
}
