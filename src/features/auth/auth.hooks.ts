// src/features/auth/auth.hooks.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { checkSession, login as loginApi, logout as logoutApi } from "./auth.api";
import { authKeys, meQueryOptions } from "./auth.query";
import { useAuthStore } from "@/store/auth-store";
import { normalizeAuthSession, setStoredAuth } from "@/lib/auth";

/**
 * useLoginMutation — for use in LoginForm (renders OUTSIDE RouterProvider).
 * Does not use useRouter. Updates the Zustand auth store on success,
 * which causes AuthGate to automatically render the dashboard.
 */

export function useLoginMutation() {
  const authStore = useAuthStore;

  return useMutation({
    mutationFn: loginApi,
    onSuccess: async (data) => {
      const session = normalizeAuthSession(data);
      if (session) {
        setStoredAuth(session);
      }

      if (session) {
        try {
          const sessionUser = await checkSession();
          setStoredAuth({
            ...session,
            user: sessionUser,
          });
          authStore.getState().login(sessionUser);
        } catch {
          if (session.user) {
            authStore.getState().login(session.user);
          }
        }
      }

      window.history.replaceState(null, "", "/");
    },
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: logoutApi,
    onSuccess: () => {
      localStorage.removeItem("auth");
      useAuthStore.getState().logout();
    },
  });
}

/**
 * useAuth — for use in components INSIDE RouterProvider (dashboard pages, navbar, sidebar).
 * Uses useRouter for navigation on logout.
 */
export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const meQuery = useQuery(meQueryOptions);

  const loginMutation = useMutation({
    mutationFn: loginApi,
    onSuccess: async (data) => {
      const session = normalizeAuthSession(data);
      if (session) {
        setStoredAuth(session);
      }

      let sessionUser = session?.user;

      if (session) {
        try {
          sessionUser = await checkSession();
          setStoredAuth({
            ...session,
            user: sessionUser,
          });
          useAuthStore.getState().login(sessionUser);
        } catch {
          if (session.user) {
            useAuthStore.getState().login(session.user);
          }
        }
      }

      queryClient.setQueryData(authKeys.me, sessionUser?.username ?? data.data.username);

      await router.invalidate();

      router.navigate({
        to: "/",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutApi,
    onSettled: async () => {
      localStorage.removeItem("auth");

      queryClient.setQueryData(authKeys.me, null);
      queryClient.removeQueries({
        queryKey: authKeys.me,
      });

      // Update auth store so AuthGate switches back to login
      useAuthStore.getState().logout();

      await router.invalidate();

      router.navigate({
        to: "/login",
      });
    },
  });

  return {
    user: meQuery.data,
    isLoading: meQuery.isLoading,
    isAuthenticated: !!meQuery.data,

    login: loginMutation.mutate,
    logout: logoutMutation.mutate,

    loginStatus: loginMutation.status,
    logoutStatus: logoutMutation.status,
  };
}
