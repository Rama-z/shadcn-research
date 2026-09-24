import { toast } from "sonner";

import type { MutationFeedback } from "../application/mutations/mutation-feedback";

export const mutationFeedback: MutationFeedback = {
  success: (message) => toast.success(message),
  error: (error, fallback) =>
    toast.error(error instanceof Error && error.message.trim() ? error.message : fallback),
};
