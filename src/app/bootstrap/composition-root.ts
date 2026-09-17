import { QueryClient } from "@tanstack/react-query";
import axios from "axios";

import { createAppRouter } from "@/routes/router";
import { createAuthComposition } from "@/features/auth/composition";
import { configureAxiosAuth } from "@/lib/axios";
import { getApiUrl } from "@/lib/runtime-config";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

const authHttpClient = axios.create({ baseURL: getApiUrl() });
export const auth = createAuthComposition({
  storage: localStorage,
  client: authHttpClient,
  clearUserCache: () => queryClient.clear(),
});

configureAxiosAuth({
  loadCredential: auth.loadCredential,
  refreshCredential: auth.refreshCredential,
  onTerminalFailure: () => auth.service.expireSession(),
});

export const router = createAppRouter(queryClient, auth.service);

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
