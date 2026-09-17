/** Mendefinisikan error terklasifikasi untuk membedakan kegagalan sesi yang permanen dan sementara. */
export type AuthSessionFailureKind = "terminal" | "transient";

export class AuthSessionFailure extends Error {
  constructor(
    readonly kind: AuthSessionFailureKind,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "AuthSessionFailure";
  }
}
