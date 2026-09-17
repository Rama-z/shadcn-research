/** Menandai respons API autentikasi yang tidak sesuai dengan kontrak data yang diharapkan. */
export class AuthContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthContractError";
  }
}
