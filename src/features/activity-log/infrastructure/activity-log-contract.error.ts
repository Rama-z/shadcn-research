export class ActivityLogContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActivityLogContractError";
  }
}
