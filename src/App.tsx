import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { useEffect } from "react";

import { auth, queryClient, router } from "@/app/bootstrap/composition-root";
import { AuthProvider, useAuth } from "@/app/auth";

import { useThemeStore } from "@/store/theme-store";

function AppRouter() {
  const { state } = useAuth();
  const { theme } = useThemeStore();

  useEffect(() => {
    // Initialize theme based on store preference
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    if (state.status !== "restoring") void router.invalidate();
  }, [state]);

  if (state.status === "restoring") {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-linear-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/25">
            <img
              src="/assets/images/logo-telkomsel.png"
              alt="Telkomsel Logo"
              className="h-10 w-auto object-contain"
            />
          </div>
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

function App() {
  const currentTheme = useThemeStore((s) => s.theme);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider service={auth.service}>
        <AppRouter />
        <Toaster
          theme={currentTheme}
          position="bottom-right"
          richColors
          className="pointer-events-auto z-[1000000000]"
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
