import { Moon, Sun, ChevronRight } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { useMetadataBreadcrumbStore } from "@/store/metadata-breadcrumb-store";
import { useThemeStore } from "@/store/theme-store";
import { useLogoutMutation } from "@/features/auth/auth.hooks";
import { findMetadataSelection } from "@/features/metadata/components/metadata-data";
import { getStoredAuth } from "@/lib/auth";

// ─── Route → Breadcrumb map ────────────────────────
interface BreadcrumbEntry {
  category?: string | string[];
  page: string;
}

const routeBreadcrumbs: Record<string, BreadcrumbEntry> = {
  "/": { page: "Dashboard", category: "Dashboard" },
  "/data-quality": { category: "Data Management", page: "Data Quality" },
  "/cdc-connector": { category: "CDC", page: "CDC Connector" },
  "/cdc-connector/source": { category: ["CDC", "CDC Connector"], page: "Source" },
  "/cdc-connector/destination": { category: ["CDC", "CDC Connector"], page: "Destination" },
  "/cdc-guideline": { category: "CDC", page: "CDC Guideline" },
  "/metadata": { category: "Data Management", page: "Metadata" },
  "/reference": { category: "Data Management", page: "Reference" },
  "/activity-log": { category: "Monitoring", page: "Activity Log" },
  "/feature-management": { category: "Configuration", page: "Feature Management" },
  "/users": { category: "User Management", page: "Users" },
  "/roles": { category: "User Management", page: "Roles" },
  "/permissions": { category: "User Management", page: "Permissions" },
  "/settings": { page: "Settings" },
  "/no-access": { page: "No Access" },
};

function Breadcrumb() {
  const location = useRouterState({ select: (s) => s.location });
  const metadataDetailId = location.pathname.match(/^\/metadata\/([^/]+)$/)?.[1];
  const decodedMetadataId = metadataDetailId ? decodeURIComponent(metadataDetailId) : undefined;
  const storedMetadataId = useMetadataBreadcrumbStore((state) => state.metadataId);
  const storedMetadataLabel = useMetadataBreadcrumbStore((state) => state.label);
  const metadataSelection = decodedMetadataId
    ? findMetadataSelection(decodedMetadataId)
    : undefined;
  const metadataLabel =
    storedMetadataId === decodedMetadataId ? storedMetadataLabel : metadataSelection?.row.metric;
  const entry = decodedMetadataId
    ? {
        category: ["Data Management", "Metadata"],
        page: metadataLabel ?? "Metadata Detail",
      }
    : (routeBreadcrumbs[location.pathname] ?? { page: "Page" });
  const categories = Array.isArray(entry.category)
    ? entry.category
    : entry.category
      ? [entry.category]
      : [];

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      {categories.map((category) => (
        <div key={category} className="flex items-center gap-1.5">
          <span className="text-muted-foreground">{category}</span>
          <ChevronRight className="text-muted-foreground/60 h-3.5 w-3.5" />
        </div>
      ))}
      <span className="text-foreground font-medium">{entry.page}</span>
    </nav>
  );
}

// ─── Navbar ─────────────────────────────────────────
export function Navbar() {
  const { user } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const logoutMutation = useLogoutMutation();
  const isDark = theme === "dark";

  const handleLogout = () => {
    const refreshToken = getStoredAuth()?.refreshToken;
    logoutMutation.mutate(refreshToken ? { refreshToken } : undefined);
  };

  return (
    <header className="border-border bg-card flex h-16 shrink-0 items-center gap-4 border-b px-6">
      {/* Breadcrumb */}
      <Breadcrumb />

      {/* Spacer */}
      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* <Button variant="ghost" size="icon" className="rounded-lg">
          <Info className="text-foreground h-4 w-4" />
        </Button>

        <Button variant="ghost" size="icon" className="relative rounded-lg">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-violet-600" />
        </Button> */}

        <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-lg">
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 cursor-pointer rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarImage src={undefined} alt={user?.fullname} />
                <AvatarFallback className="bg-linear-to-br from-violet-500 to-indigo-500 text-sm text-white">
                  {user?.fullname?.charAt(0) ?? "U"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-general-background w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm leading-none font-medium">{user?.fullname}</p>
                <p className="text-muted-foreground text-xs leading-none">{user?.username}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* <DropdownMenuItem>Profile</DropdownMenuItem> */}
            <DropdownMenuItem asChild>
              <Link to="/settings">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
