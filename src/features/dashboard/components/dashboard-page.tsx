import DashboardBanner from "./dashboard-banner";
import DashboardChart from "./dashboard-chart";
import { useDashboardPage } from "../dashboard.hooks";

export default function DashboardPage() {
  const dashboard = useDashboardPage();

  return (
    <div className="flex w-full flex-col gap-6">
      <DashboardBanner
        dailySummary={dashboard.dailySummary}
        lastUpdated={dashboard.lastUpdated}
        isRefreshing={dashboard.isRefreshing}
        isLoading={dashboard.isLoading}
        onRefresh={dashboard.onRefresh}
      />
      <DashboardChart {...dashboard.chart} />
    </div>
  );
}
