import { useMutation } from "@tanstack/react-query";

import { cdcSslUploadCommand } from "../composition";

export function useCdcSslUploadMutation() {
  return useMutation({ mutationFn: cdcSslUploadCommand.upload });
}
