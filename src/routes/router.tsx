import {
  createRouter,
  createRoute,
  createRootRouteWithContext,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import type { RouterHistory } from "@tanstack/react-router";

import { DashboardPage } from "@/features/dashboard";
import { ActivityLogPage } from "@/features/activity-log";
import { canPrincipalAccessPath, LoginForm } from "@/features/auth";
import { DataQualityPage } from "@/features/data-quality";
import { MetadataDetailPage, MetadataPage } from "@/features/metadata";
import { CDCConnectorDetailPage, CDCConnectorPage, GuidelinePage } from "@/features/cdc";

import {
  FeatureManagementPage,
  RolesPage,
  SettingsPage,
  UsersPage,
} from "@/features/access-control";
import { ReferencePage } from "@/features/reference";
import { NoAccessPage } from "./no-access-page";

import { DashboardLayout } from "../components/layout/dashboard-layout.tsx";
import { routePolicies } from "@/app/navigation";
type AuthPrincipal = Parameters<typeof canPrincipalAccessPath>[1];
type RouterAuthState =
  | { readonly status: "restoring" | "anonymous" }
  | { readonly status: "authenticated"; readonly principal: AuthPrincipal };

interface RouterAuthService {
  getState(): RouterAuthState;
}

interface AppRouterContext {
  readonly queryClient: QueryClient;
  readonly auth: RouterAuthService;
}

// ─── Root Route ─────────────────────────────────────
const rootRoute = createRootRouteWithContext<AppRouterContext>()({
  component: () => <Outlet />,
});

// ─── Login Route ────────────────────────────────────
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: ({ context }) => {
    if (context.auth.getState().status === "authenticated") {
      throw redirect({ to: "/" });
    }
  },
  component: LoginForm,
});

const layoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "authenticated",
  component: DashboardLayout,
  beforeLoad: ({ context }) => {
    if (context.auth.getState().status !== "authenticated") {
      throw redirect({ to: "/login", replace: true });
    }
  },
});

const guardRouteAccess = (context: AppRouterContext, path: string) => {
  const state = context.auth.getState();
  if (state.status !== "authenticated") {
    throw redirect({ to: "/login", replace: true });
  }
  if (!canPrincipalAccessPath(path, state.principal, routePolicies)) {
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
  beforeLoad: ({ context }) => guardRouteAccess(context, "/"),
  component: DashboardPage,
});

// ─── Data Quality Route ─────────────────────────────
const dataQualityRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/data-quality",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/data-quality"),
  component: DataQualityPage,
});

// ─── Metadata Route ─────────────────────────────────
const metadataRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/metadata",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/metadata"),
  component: MetadataPage,
});

const metadataDetailRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/metadata/$metadataId",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/metadata"),
  component: MetadataDetailPage,
});

// ─── Reference Route ────────────────────────────────
const referenceRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/reference",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/reference"),
  component: ReferencePage,
});

// ─── CDC Route ─────────────────────────────
const cdcConnectorRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/cdc-connector"),
  component: CDCConnectorPage,
});

const cdcConnectorSourceRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector/source",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/cdc-connector/source"),
  component: () => <CDCConnectorDetailPage kind="source" />,
});

const cdcConnectorDestinationRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-connector/destination",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/cdc-connector/destination"),
  component: () => <CDCConnectorDetailPage kind="destination" />,
});

const cdcGuidelineRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/cdc-guideline",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/cdc-guideline"),
  component: GuidelinePage,
});

// ─── Activity Log Route ─────────────────────────────
const activityLogRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/activity-log",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/activity-log"),
  component: ActivityLogPage,
});

// ─── Feature Management Route ───────────────────────
const featureManagementRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/feature-management",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/feature-management"),
  component: FeatureManagementPage,
});

// ─── Users Route ────────────────────────────────────
const usersRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/users",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/users"),
  component: UsersPage,
});

// ─── Roles Route ────────────────────────────────────
const rolesRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/roles",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/roles"),
  component: RolesPage,
});

// ─── Permissions Route ──────────────────────────────
const permissionsRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/permissions",
  beforeLoad: ({ context }) => {
    guardRouteAccess(context, "/permissions");
    throw redirect({ to: "/roles", replace: true });
  },
});

// ─── Settings Route ─────────────────────────────────
const settingsRoute = createRoute({
  getParentRoute: () => layoutRoute,
  path: "/settings",
  beforeLoad: ({ context }) => guardRouteAccess(context, "/settings"),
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
export function createAppRouter(
  queryClient: QueryClient,
  auth: RouterAuthService,
  history?: RouterHistory
) {
  return createRouter({
    routeTree,
    ...(history ? { history } : {}),
    context: {
      queryClient,
      auth,
    },
  });
}
