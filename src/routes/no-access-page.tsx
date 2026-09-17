import { ArrowRight, ShieldAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/app/auth";
import { navigableRoutes, routePolicies } from "@/app/navigation";
import { canPrincipalAccessPath } from "@/features/auth";
import { cn } from "@/lib/utils";

export function NoAccessPage() {
  const { principal } = useAuth();
  const accessibleRoutes = navigableRoutes.filter((route) =>
    canPrincipalAccessPath(route.path, principal, routePolicies)
  );

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <div className="w-full max-w-2xl space-y-6 text-center">
        <div className="bg-destructive/10 text-destructive mx-auto flex h-14 w-14 items-center justify-center rounded-full">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Anda Tidak Memiliki Akses</h1>
          <p className="text-muted-foreground mx-auto max-w-xl text-sm">
            Halaman ini membutuhkan permission yang belum tersedia pada role Anda. Silakan kembali
            ke halaman yang dapat Anda akses melalui sidebar atau pilihan di bawah ini.
          </p>
        </div>

        {accessibleRoutes.length > 0 && (
          <Card className="text-left">
            <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
              {accessibleRoutes.map((route) => (
                <Link
                  key={route.path}
                  to={route.path}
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
