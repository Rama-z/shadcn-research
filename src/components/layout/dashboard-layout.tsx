import { Outlet } from "@tanstack/react-router";
import { Sidebar } from "./sidebar.tsx";
import { Navbar } from "./navbar.tsx";
import { useSidebarStore } from "@/store/sidebar-store";
import { cn } from "@/lib/utils";

export function DashboardLayout() {
  const isCollapsed = useSidebarStore((s) => s.isCollapsed);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      {/* will-change: transform isolates main content to its own GPU layer,
          preventing the heavy SVG dashboard assets from being repainted
          during the sidebar collapse/expand animation. */}
      <div
        className={cn(
          "flex flex-1 flex-col p-4 pl-0 transition-all duration-300",
          isCollapsed ? "ml-[68px]" : "ml-60"
        )}
        style={{ willChange: "transform" }}
      >
        <div className="flex h-full flex-col overflow-hidden rounded-[12px] border border-border bg-card shadow-xs">
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 text-foreground">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
