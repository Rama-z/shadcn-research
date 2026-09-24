export type MetadataFailureKind = "forbidden" | "transient" | "contract";

export class MetadataFailure extends Error {
  constructor(
    readonly kind: MetadataFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "MetadataFailure";
  }
}
