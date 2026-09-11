import { ActivityLogTable } from "@/features/activity-log/components/activity-log-table";

export function ActivityLogPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Activity Log</h1>
        <p className="mt-1 text-muted-foreground">View system activity and audit logs.</p>
      </div>

      <ActivityLogTable />
    </div>
  );
}
