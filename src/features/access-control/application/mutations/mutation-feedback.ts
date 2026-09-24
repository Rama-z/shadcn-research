export interface MutationFeedback {
  success(message: string): void;
  error(error: unknown, fallback: string): void;
}
