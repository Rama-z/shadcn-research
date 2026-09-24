import { useState } from "react";
import { Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import {
  ShieldCheck,
  Database,
  BookOpen,
  ScrollText,
  Settings,
  ChevronLeft,
  LogOut,
  Shield,
  User,
  LayoutDashboard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { navigableRoutes, type NavigationIconId } from "@/app/navigation";
import { useAuth } from "@/app/auth";
import { Button } from "@/components/ui/button";
import { useSidebarStore } from "@/store/sidebar-store";
import { UnemLogo } from "../organisms/svg-resource/unem-logo/UnemLogo.tsx";
import { LogoutConfirmationDialog } from "./logout-confirmation-dialog";

const iconById = {
  dashboard: LayoutDashboard,
  "shield-check": ShieldCheck,
  database: Database,
  book: BookOpen,
  document: ScrollText,
  settings: Settings,
  shield: Shield,
  user: User,
} satisfies Record<NavigationIconId, typeof LayoutDashboard>;

const sectionNames = ["DASHBOARD", "DATA MANAGEMENT", "CDC", "MONITORING", "CONFIGURATION"];

export function Sidebar() {
  const { isCollapsed, setCollapsed } = useSidebarStore();
  const auth = useAuth();
  const matchRoute = useMatchRoute();
  const navigate = useNavigate();
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);

  const canAccessItem = (item: (typeof navigableRoutes)[number]) =>
    item.requiredAnyOf.some((featureKey) => auth.hasFeature(featureKey));
  const accessibleMenuSections = sectionNames
    .map((title) => ({
      title,
      items: navigableRoutes.filter(
        (item) =>
          item.navigation.placement === "main" &&
          item.navigation.section === title &&
          canAccessItem(item)
      ),
    }))
    .filter((section) => section.items.length > 0);
  const accessibleBottomNav = navigableRoutes.filter(
    (item) => item.navigation.placement === "bottom" && canAccessItem(item)
  );

  // Logout function
  const handleLogout = async () => {
    await auth.logout();
    await navigate({ to: "/login", replace: true });
  };

  return (
    <aside
      className={cn(
        "border-border bg-card fixed top-0 left-0 z-40 flex h-screen flex-col border-r-0 transition-all duration-300",
        isCollapsed ? "w-[68px]" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center px-4">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <img
              src="/assets/images/logo-telkomsel.png"
              alt="Telkomsel Logo"
              className="h-8 w-auto object-contain"
            />
            <div className="text-foreground flex flex-col">
              <div className="origin-left scale-[0.85]">
                <UnemLogo />
              </div>
              <span className="text-muted-foreground text-[10px] leading-tight font-normal tracking-[0.005em]">
                Network Management
              </span>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="mx-auto">
            <img
              src="/assets/images/logo-telkomsel.png"
              alt="Telkomsel Logo"
              className="h-8 w-auto object-contain"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
        {accessibleMenuSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!isCollapsed && (
              <h3 className="text-muted-foreground/70 px-3 py-2 text-[11px] font-semibold tracking-wider">
                {section.title}
              </h3>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = iconById[item.navigation.icon];
                const isActive = matchRoute({
                  to: item.path,
                  fuzzy: item.path !== "/cdc-connector",
                });
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "group flex items-center gap-3 rounded-md py-2 pl-2.5 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-[#172554] text-white shadow-xs"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-white"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    {!isCollapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-0.5 px-4 pb-4">
        {accessibleBottomNav.map((item) => {
          const Icon = iconById[item.navigation.icon];
          const isActive = matchRoute({ to: item.path, fuzzy: true });
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[#172554] text-white shadow-xs"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        <button
          onClick={() => setLogoutConfirmationOpen(true)}
          type="button"
          className="group text-foreground/80 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 hover:bg-red-500/10 hover:text-red-500 dark:hover:bg-red-500/20"
        >
          <LogOut className="text-muted-foreground h-4 w-4 shrink-0 transition-colors group-hover:text-red-500" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>

      <LogoutConfirmationDialog
        open={logoutConfirmationOpen}
        onOpenChange={setLogoutConfirmationOpen}
        onConfirm={handleLogout}
      />

      {/* Collapse toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="border-border bg-background absolute top-20 -right-3 h-6 w-6 cursor-pointer rounded-full border shadow-xs"
        onClick={() => setCollapsed(!isCollapsed)}
      >
        <ChevronLeft
          className={cn("h-3 w-3 transition-transform duration-200", isCollapsed && "rotate-180")}
        />
      </Button>
    </aside>
  );
}
