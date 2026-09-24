import { useState } from "react";
import { Moon, Sun, ChevronRight } from "lucide-react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/app/auth";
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
import { useDynamicBreadcrumbStore } from "@/shared/presentation/dynamic-breadcrumb-store";
import { useThemeStore } from "@/store/theme-store";
import { findRouteEntry } from "@/app/navigation";
import { LogoutConfirmationDialog } from "./logout-confirmation-dialog";

function Breadcrumb() {
  const location = useRouterState({ select: (s) => s.location });
  const isMetadataDetail = /^\/metadata\/[^/]+$/.test(location.pathname);
  const dynamicPath = useDynamicBreadcrumbStore((state) => state.path);
  const dynamicLabel = useDynamicBreadcrumbStore((state) => state.label);
  const metadataLabel = dynamicPath === location.pathname ? dynamicLabel : undefined;
  const catalogEntry = findRouteEntry(location.pathname);
  const breadcrumb = isMetadataDetail
    ? ["Data Management", "Metadata", metadataLabel ?? "Metadata Detail"]
    : (catalogEntry?.breadcrumb ?? [location.pathname === "/no-access" ? "No Access" : "Page"]);
  const categories = breadcrumb.slice(0, -1);
  const page = breadcrumb[breadcrumb.length - 1] ?? "Page";

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      {categories.map((category) => (
        <div key={category} className="flex items-center gap-1.5">
          <span className="text-muted-foreground">{category}</span>
          <ChevronRight className="text-muted-foreground/60 h-3.5 w-3.5" />
        </div>
      ))}
      <span className="text-foreground font-medium">{page}</span>
    </nav>
  );
}

// ─── Navbar ─────────────────────────────────────────
export function Navbar() {
  const { principal: user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const isDark = theme === "dark";

  const handleLogout = async () => {
    await logout();
    await navigate({ to: "/login", replace: true });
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

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="cursor-pointer rounded-lg"
        >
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
            <DropdownMenuItem
              onSelect={() => setLogoutConfirmationOpen(true)}
              className="text-destructive"
            >
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <LogoutConfirmationDialog
        open={logoutConfirmationOpen}
        onOpenChange={setLogoutConfirmationOpen}
        onConfirm={handleLogout}
      />
    </header>
  );
}
