import { Link, useMatchRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  ShieldCheck,
  Database,
  BookOpen,
  ScrollText,
  Cog,
  Settings,
  ChevronLeft,
  LogOut,
  Shield,
  User,
  LayoutDashboard,
  CircleDot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getStoredAuth, hasFeature, setStoredAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { useSidebarStore } from "@/store/sidebar-store";
import { UnemLogo } from "../organisms/svg-resource/unem-logo/UnemLogo.tsx";
import { useLogoutMutation } from "@/features/auth/auth.hooks.ts";
import { useAuthStore } from "@/store/auth-store";
import { checkSession } from "@/features/auth/auth.api";

const menuSections = [
  {
    title: "DASHBOARD",
    items: [
      {
        name: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
        requiredFeatures: ["READ_HOME", "READ_DASHBOARD", "READ_NEW_DASHBOARD"],
      },
    ],
  },
  {
    title: "DATA MANAGEMENT",
    items: [
      {
        name: "Data Quality",
        href: "/data-quality",
        icon: ShieldCheck,
        requiredFeatures: ["DATA_QUALITY_PUBLIC_ROLE"],
      },
      { name: "Metadata", href: "/metadata", icon: Database, requiredFeatures: ["READ_METADATA"] },
      {
        name: "Reference",
        href: "/reference",
        icon: BookOpen,
        requiredFeatures: ["DATA_REFERENCE_PUBLIC_ROLE"],
      },
    ],
  },
  {
    title: "CDC",
    items: [
      {
        name: "CDC Connector",
        href: "/cdc-connector",
        icon: Database,
        requiredFeatures: ["READ_CDC_CONNECTOR"],
      },
      {
        name: "Source",
        href: "/cdc-connector/source",
        icon: CircleDot,
        requiredFeatures: ["READ_CDC_SOURCE"],
      },
      {
        name: "Destination",
        href: "/cdc-connector/destination",
        icon: CircleDot,
        requiredFeatures: ["READ_CDC_DESTINATION"],
      },
      {
        name: "Guidelines",
        href: "/cdc-guideline",
        icon: ScrollText,
        requiredFeatures: ["READ_CDC_GUIDELINE"],
      },
    ],
  },
  {
    title: "MONITORING",
    items: [
      {
        name: "Activity Log",
        href: "/activity-log",
        icon: ScrollText,
        requiredFeatures: ["READ_ACTIVITY"],
      },
    ],
  },
  {
    title: "CONFIGURATION",
    items: [
      {
        name: "Feature Management",
        href: "/feature-management",
        icon: Cog,
        requiredFeatures: ["READ_FEATURE"],
      },
      {
        name: "Roles Management",
        href: "/roles",
        icon: Shield,
        requiredFeatures: ["READ_ROLE"],
      },
      {
        name: "User Management",
        href: "/users",
        icon: User,
        requiredFeatures: ["READ_USER"],
      },
    ],
  },
];

const bottomNav = [
  { name: "Settings", href: "/settings", icon: Settings, requiredFeatures: ["READ_PROFILE"] },
];

export function Sidebar() {
  const { isCollapsed, setCollapsed } = useSidebarStore();
  const user = useAuthStore((state) => state.user);
  const matchRoute = useMatchRoute();
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    let isMounted = true;

    const syncSession = async () => {
      try {
        const sessionUser = await checkSession();

        if (!isMounted) {
          return;
        }

        const storedAuth = getStoredAuth();

        if (storedAuth) {
          setStoredAuth({
            ...storedAuth,
            user: sessionUser,
          });
        }

        useAuthStore.getState().login(sessionUser);
      } catch (error) {
        console.error("Failed to sync session permissions:", error);
      }
    };

    syncSession();
    window.addEventListener("focus", syncSession);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", syncSession);
    };
  }, []);

  const canAccessItem = (item: { requiredFeatures: string[] }) =>
    item.requiredFeatures.some((featureKey) => hasFeature(featureKey, user));

  const accessibleMenuSections = menuSections
    .map((section) => ({
      ...section,
      items: section.items.filter(canAccessItem),
    }))
    .filter((section) => section.items.length > 0);
  const accessibleBottomNav = bottomNav.filter(canAccessItem);

  // Logout function
  const handleLogout = async () => {
    const refreshToken = JSON.parse(localStorage.getItem("auth") as string).refreshToken;
    try {
      await logoutMutation.mutateAsync({
        refreshToken,
      });
    } catch (error) {
      console.error(error);
    }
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
                const isActive = matchRoute({
                  to: item.href,
                  fuzzy: item.href !== "/cdc-connector",
                });
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-md py-2 pl-2.5 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-[#172554] text-white shadow-xs"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-white"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    {!isCollapsed && <span>{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-0.5 px-4 pb-4">
        {accessibleBottomNav.map((item) => {
          const isActive = matchRoute({ to: item.href, fuzzy: true });
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[#172554] text-white shadow-xs"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {!isCollapsed && <span>{item.name}</span>}
            </Link>
          );
        })}

        <button
          onClick={handleLogout}
          className="group text-foreground/80 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 hover:bg-red-500/10 hover:text-red-500 dark:hover:bg-red-500/20"
        >
          <LogOut className="text-muted-foreground h-4 w-4 shrink-0 transition-colors group-hover:text-red-500" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="border-border bg-background absolute top-20 -right-3 h-6 w-6 rounded-full border shadow-xs"
        onClick={() => setCollapsed(!isCollapsed)}
      >
        <ChevronLeft
          className={cn("h-3 w-3 transition-transform duration-200", isCollapsed && "rotate-180")}
        />
      </Button>
    </aside>
  );
}
