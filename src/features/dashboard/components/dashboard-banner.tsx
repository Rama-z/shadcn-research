import { RefreshCw } from "lucide-react";

import bannerBg from "@/assets/banner-background.webp";
import completenessSvg from "@/assets/completeness.svg";
import timelinessSvg from "@/assets/timeliness.svg";
import validitySvg from "@/assets/validity.svg";

import type { TDashboardBannerProps, TDashboardCardProps } from "../dashboard.types";
import DashboardCard from "./dashboard-card";

export default function DashboardBanner({
  dailySummary,
  lastUpdated,
  isRefreshing,
  isLoading,
  onRefresh,
}: TDashboardBannerProps) {
  const cards: TDashboardCardProps[] = [
    {
      title: "Completeness Breach SLA",
      value: dailySummary?.completeness.percentage ?? 0,
      percentage: dailySummary?.completeness.delta ?? 0,
      icon: completenessSvg,
      iconAlt: "Completeness",
    },
    {
      title: "Timeliness Breach SLA",
      value: dailySummary?.timeliness.percentage ?? 0,
      percentage: dailySummary?.timeliness.delta ?? 0,
      icon: timelinessSvg,
      iconAlt: "Timeliness",
    },
    {
      title: "Validity Breach SLA",
      value: dailySummary?.validity.percentage ?? 0,
      percentage: dailySummary?.validity.delta ?? 0,
      icon: validitySvg,
      iconAlt: "Validity",
    },
  ];

  return (
    <div
      className="relative flex w-full flex-col gap-6 overflow-hidden rounded-2xl bg-cover bg-center bg-no-repeat p-6 text-white shadow-lg"
      style={{
        backgroundImage: `url(${bannerBg})`,
        // Isolate this element to its own GPU layer so the heavy SVG
        // background is not repainted during sidebar collapse/expand.
        willChange: "transform",
        contain: "paint",
      }}
    >
      <div className="z-10 flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">👋 Welcome!</h1>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="text-general-primary-foreground flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm backdrop-blur-xs transition-colors hover:bg-white/10"
        >
          <RefreshCw
            className={`h-4 w-4 transition-transform duration-700 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span>Last Update on {lastUpdated}</span>
        </button>
      </div>

      <div className="z-10 grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <DashboardCard key={card.title} {...card} isLoading={isLoading} />
        ))}
      </div>
    </div>
  );
}
