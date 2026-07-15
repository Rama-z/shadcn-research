import { ArrowRight, ShieldAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { canAccessPath } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

const fallbackRoutes = [
  { label: "Dashboard", href: "/" },
  { label: "Data Quality", href: "/data-quality" },
  { label: "Metadata", href: "/metadata" },
  { label: "Reference", href: "/reference" },
  { label: "CDC Connector", href: "/cdc-connector" },
  { label: "Source", href: "/cdc-connector/source" },
  { label: "Destination", href: "/cdc-connector/destination" },
  { label: "Guidelines", href: "/cdc-guideline" },
  { label: "Activity Log", href: "/activity-log" },
  { label: "Feature Management", href: "/feature-management" },
  { label: "Role Management", href: "/roles" },
  { label: "User Management", href: "/users" },
  { label: "Settings", href: "/settings" },
];

export function NoAccessPage() {
  const { user } = useAuthStore();
  const accessibleRoutes = fallbackRoutes.filter((route) => canAccessPath(route.href, user));

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <div className="w-full max-w-2xl space-y-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Anda Tidak Memiliki Akses</h1>
          <p className="mx-auto max-w-xl text-sm text-muted-foreground">
            Halaman ini membutuhkan permission yang belum tersedia pada role Anda. Silakan kembali
            ke halaman yang dapat Anda akses melalui sidebar atau pilihan di bawah ini.
          </p>
        </div>

        {accessibleRoutes.length > 0 && (
          <Card className="text-left">
            <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
              {accessibleRoutes.map((route) => (
                <Link
                  key={route.href}
                  to={route.href}
                  className={cn(buttonVariants({ variant: "outline-solid" }), "justify-between")}
                >
                  {route.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
