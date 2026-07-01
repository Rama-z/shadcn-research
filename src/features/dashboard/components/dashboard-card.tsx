import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib";

const DashboardCard: React.FC<{
  title: string;
  value: number;
  percentage: number;
  icon: string;
  isLoading?: boolean;
}> = ({ title, value, percentage, icon, isLoading }) => {
  const arrowColor = () => {
    if (percentage < 2) {
      return "text-red-300";
    }
    if (percentage < 5) {
      return "text-yellow-300";
    }
    return "text-green-300";
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-center gap-4 rounded-xl border border-general-border bg-card-card p-4 shadow-sm">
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
          "flex items-center gap-4 rounded-xl border border-general-border bg-card-card p-4 text-slate-900 shadow-sm"
        )}
      >
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-pink-100">
          {/* {icon} */}
          <img src={icon} alt="validity icon" className="h-12 w-12 object-contain" />
        </div>

        <div className="flex flex-1 flex-col">
          <span className="text-sm font-medium text-general-foreground">{title}</span>

          <div className="mt-1 flex items-center justify-between">
            <span className={cn("text-2xl font-bold text-general-destructive")}>{value}%</span>
            <div className={cn("flex items-center text-xs text-general-muted-foreground")}>
              <ArrowUpRight className={"mr-0.5 h-3 w-3 " + arrowColor()} />
              <span>+{percentage}% from yesterday</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;
