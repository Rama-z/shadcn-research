import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib";

const DashboardCard: React.FC<{
  title: string;
  value: number;
  percentage: number;
  icon: string;
  isLoading?: boolean;
}> = ({ title, value, percentage, icon, isLoading }) => {
  const trendIcon =
    percentage > 0 ? (
      <ArrowUpRight className="mr-0.5 h-3 w-3 text-red-500" />
    ) : percentage < 0 ? (
      <ArrowDownRight className="mr-0.5 h-3 w-3 text-green-500" />
    ) : null;

  if (isLoading) {
    return (
      <div>
        <div className="border-general-border bg-card-card flex items-center gap-4 rounded-xl border p-4 shadow-xs">
          <Skeleton className="h-12 w-12 rounded-lg" />
          <div className="mt-1 flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <div className="mt-1 flex items-center justify-between">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className={cn(
          "border-general-border bg-card-card flex items-center gap-4 rounded-xl border p-4 text-slate-900 shadow-xs"
        )}
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-pink-100">
          {/* {icon} */}
          <img src={icon} alt="validity icon" className="h-12 w-12 object-contain" />
        </div>

        <div className="flex flex-1 flex-col">
          <span className="text-general-foreground text-sm font-medium">{title}</span>

          <div className="mt-1 flex items-center justify-between">
            <span className={cn("text-general-destructive text-2xl font-bold")}>{value}%</span>
            <div className={cn("text-general-muted-foreground flex items-center text-xs")}>
              {trendIcon}
              <span>{percentage}% from yesterday</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;
