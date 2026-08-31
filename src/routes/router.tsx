import {
  createRouter,
  createRoute,
  createRootRoute,
  Outlet,
  redirect,
} from "@tanstack/react-router";

import DashboardPage from "@/features/dashboard/components/dashboard-page";
import CDCConnectorPage from "@/features/cdc/components/cdc-connector-page";
import GuidelinePage from "@/features/cdc/components/guideline-page";
import CDCConnectorDetailPage from "@/features/cdc/components/cdc-connector-detail-page";

import { LoginForm } from "../features/auth/components/login-form.tsx";
import { UsersPage } from "./users-page";
import { RolesPage } from "./roles-page";
import { PermissionsPage } from "./permissions-page";
import { SettingsPage } from "./settings-page";
import { DataQualityPage } from "./data-quality-page";
import { ReferencePage } from "./reference-page";
import { ActivityLogPage } from "./activity-log-page";
import { FeatureManagementPage } from "./feature-management-page";
import { NoAccessPage } from "./no-access-page";

import { DashboardLayout } from "../components/layout/dashboard-layout.tsx";
import { queryClient } from "@/lib/query-client.ts";
import { checkSession } from "@/features/auth/auth.api";
import { useAuthStore } from "@/store/auth-store";
import { Metadata } from "@/features/metadata/components/metadata.tsx";
import { MetadataDetailPage } from "@/features/metadata/components/metadata-detail-page.tsx";
import { canAccessPath, clearStoredAuth, getStoredAuth, setStoredAuth } from "@/lib/auth";

// ─── Root Route ─────────────────────────────────────
const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// ─── Login Route ────────────────────────────────────
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginForm,
});

const layoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "authenticated",
  component: DashboardLayout,
  beforeLoad: async () => {
    try {
      const sessionUser = await checkSession();
      const storedAuth = getStoredAuth();

      if (storedAuth) {
        setStoredAuth({
          ...storedAuth,
          user: sessionUser,
        });
      }

      useAuthStore.getState().login(sessionUser);
    } catch {
      // Session is no longer valid — clear auth and redirect to login
      clearStoredAuth();
      useAuthStore.getState().logout();
    }
  },
});

const guardRouteAccess = async (path: string) => {
  const user = useAuthStore.getState().user || (await checkSession());

  if (!canAccessPath(path, user)) {
    throw redirect({ to: "/no-access" });
  }
};

// ─── No Access Route ───────────────────────────────
const noAccessRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/no-access",
  component: NoAccessPage,
});

// ─── Dashboard Route ────────────────────────────────
const dashboardRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/",
  beforeLoad: () => guardRouteAccess("/"),
  component: DashboardPage,
});

// ─── Data Quality Route ─────────────────────────────
const dataQualityRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/data-quality",
  beforeLoad: () => guardRouteAccess("/data-quality"),
  component: DataQualityPage,
});

// ─── Metadata Route ─────────────────────────────────
const metadataRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/metadata",
  beforeLoad: () => guardRouteAccess("/metadata"),
  component: Metadata,
});

const metadataDetailRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/metadata/$metadataId",
  beforeLoad: () => guardRouteAccess("/metadata"),
  component: MetadataDetailPage,
});

// ─── Reference Route ────────────────────────────────
const referenceRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/reference",
  beforeLoad: () => guardRouteAccess("/reference"),
  component: ReferencePage,
});

// ─── CDC Route ─────────────────────────────
const cdcConnectorRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector",
  beforeLoad: () => guardRouteAccess("/cdc-connector"),
  component: CDCConnectorPage,
});

const cdcConnectorSourceRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector/source",
  beforeLoad: () => guardRouteAccess("/cdc-connector/source"),
  component: () => <CDCConnectorDetailPage kind="source" />,
});

const cdcConnectorDestinationRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector/destination",
  beforeLoad: () => guardRouteAccess("/cdc-connector/destination"),
  component: () => <CDCConnectorDetailPage kind="destination" />,
});

const cdcGuidelineRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-guideline",
  beforeLoad: () => guardRouteAccess("/cdc-guideline"),
  component: GuidelinePage,
});

// ─── Activity Log Route ─────────────────────────────
const activityLogRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/activity-log",
  beforeLoad: () => guardRouteAccess("/activity-log"),
  component: ActivityLogPage,
});

// ─── Feature Management Route ───────────────────────
const featureManagementRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/feature-management",
  beforeLoad: () => guardRouteAccess("/feature-management"),
  component: FeatureManagementPage,
});

// ─── Users Route ────────────────────────────────────
const usersRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/users",
  beforeLoad: () => guardRouteAccess("/users"),
  component: UsersPage,
});

// ─── Roles Route ────────────────────────────────────
const rolesRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/roles",
  beforeLoad: () => guardRouteAccess("/roles"),
  component: RolesPage,
});

// ─── Permissions Route ──────────────────────────────
const permissionsRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/permissions",
  beforeLoad: () => guardRouteAccess("/permissions"),
  component: PermissionsPage,
});

// ─── Settings Route ─────────────────────────────────
const settingsRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/settings",
  beforeLoad: () => guardRouteAccess("/settings"),
  component: SettingsPage,
});

// ─── Route Tree ─────────────────────────────────────
const routeTree = rootRoute.addChildren([
  loginRoute,
  layoutRoute.addChildren([
    dashboardRoute,
    dataQualityRoute,
    metadataRoute,
    metadataDetailRoute,
    referenceRoute,
    activityLogRoute,
    featureManagementRoute,
    usersRoute,
    rolesRoute,
    permissionsRoute,
    settingsRoute,
    cdcConnectorRoute,
    cdcConnectorSourceRoute,
    cdcConnectorDestinationRoute,
    cdcGuidelineRoute,
    noAccessRoute,
  ]),
]);

// ─── Router ─────────────────────────────────────────
export const router = createRouter({
  routeTree,
  context: {
    queryClient,
  },
});

// ─── Type declaration ───────────────────────────────
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
