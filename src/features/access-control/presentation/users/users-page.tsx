import { useAuth } from "@/app/auth";

import { UserTable } from "./user-table";

export function UsersPage() {
  const { hasFeature } = useAuth();
  const permissions = {
    create: hasFeature("CREATE_USER"),
    update: hasFeature("UPDATE_USER"),
    remove: hasFeature("DELETE_USER"),
    toggleStatus: hasFeature("UPDATE_USER"),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <p className="text-muted-foreground mt-1">
          Manage user accounts, roles, and access levels.
        </p>
      </div>
      <UserTable permissions={permissions} />
    </div>
  );
}
