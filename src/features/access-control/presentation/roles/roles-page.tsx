import { useAuth } from "@/app/auth";

import { RoleTable } from "./role-table";

export function RolesPage() {
  const { hasFeature } = useAuth();
  const permissions = {
    create: hasFeature("CREATE_ROLE"),
    update: hasFeature("UPDATE_ROLE"),
    remove: hasFeature("DELETE_ROLE"),
    toggleStatus: hasFeature("UPDATE_ROLE"),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Roles Management</h1>
        <p className="text-muted-foreground mt-1">
          Configure roles and their associated permissions.
        </p>
      </div>
      <RoleTable permissions={permissions} />
    </div>
  );
}
