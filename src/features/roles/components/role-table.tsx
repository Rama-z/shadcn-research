import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Loader2,
  Plus,
  Power,
  Search,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/atoms/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRoleMutations, useRoles } from "@/features/access-control/access-control.hooks";
import type { RoleDto } from "@/features/access-control/access-control.types";
import { formatDate } from "@/lib";

import { RoleFormDialog } from "./role-form-dialog";

const ROLE_NAME_DISPLAY_WIDTH = "max-w-[14rem]";
type RoleSortKey = "name" | "description" | "featureCount" | "assignedUsers" | "status" | "lastModifiedDate";
type RoleSortDirection = "ASC" | "DESC";
type RoleSortState = { key: RoleSortKey; direction: RoleSortDirection } | null;

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: RoleSortKey;
  sort: RoleSortState;
  onSort: (sortKey: RoleSortKey) => void;
}) {
  const isActive = sort?.key === sortKey;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1.5 px-2"
      onClick={() => onSort(sortKey)}
    >
      {label}
      <ArrowUpDown className={`h-3.5 w-3.5 ${isActive ? "opacity-100" : "opacity-45"}`} />
      {isActive && <span className="text-muted-foreground text-[11px]">{sort.direction}</span>}
    </Button>
  );
}

export function RoleTable() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState<RoleSortState>(null);
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<RoleDto | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const params = useMemo(
    () => ({
      smartSearch: search,
      page,
      size: rowsPerPage,
      sortBy: sort?.key,
      sortDir: sort?.direction,
    }),
    [page, rowsPerPage, search, sort]
  );
  const rolesQuery = useRoles(params);
  const mutations = useRoleMutations();

  const roles = rolesQuery.data?.data?.content ?? [];
  const totalPages = rolesQuery.data?.data?.totalPages ?? 0;
  const totalElements = rolesQuery.data?.data?.totalElements ?? 0;
  const startItem = totalElements === 0 ? 0 : page * rowsPerPage + 1;
  const endItem = Math.min((page + 1) * rowsPerPage, totalElements);

  const handleSort = (sortKey: RoleSortKey) => {
    setSort((current) => {
      if (!current || current.key !== sortKey) {
        return { key: sortKey, direction: "ASC" };
      }

      if (current.direction === "ASC") {
        return { key: sortKey, direction: "DESC" };
      }

      return null;
    });
    setPage(0);
  };

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="relative min-w-64 flex-1">
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Search roles"
            className="pr-9"
          />
          <Search className="text-muted-foreground absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
        </div>
        <Button
          onClick={() => {
            setEditingRole(null);
            setIsFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Role
        </Button>
      </div>

      <div className="overflow-hidden border-t">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-64">
                <SortHeader
                  label="Name"
                  sortKey="name"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Description"
                  sortKey="description"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Features"
                  sortKey="featureCount"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Users"
                  sortKey="assignedUsers"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Status"
                  sortKey="status"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Last Modified"
                  sortKey="lastModifiedDate"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead className="w-32 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rolesQuery.isFetching ? (
              <TableRow>
                <TableCell colSpan={7} className="h-48 text-center">
                  <div className="text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading roles...
                  </div>
                </TableCell>
              </TableRow>
            ) : roles.length ? (
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="w-64 font-medium">
                    <span
                      className={`block ${ROLE_NAME_DISPLAY_WIDTH} truncate`}
                      title={role.name}
                    >
                      {role.name}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-80 truncate">{role.description || "-"}</TableCell>
                  <TableCell>{role.featureCount ?? 0}</TableCell>
                  <TableCell>{role.assignedUsers ?? 0}</TableCell>
                  <TableCell>
                    <Badge variant={role.status ?? role.isActive ? "default" : "secondary"}>
                      {role.status ?? role.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(role.lastModifiedDate || role.createdDate)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setEditingRole(role);
                          setIsFormOpen(true);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => mutations.toggleStatus.mutate(role.id)}
                      >
                        <Power className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setRoleToDelete(role)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                  No roles found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4">
        <div className="text-muted-foreground text-sm">
          Showing {startItem}-{endItem} of {totalElements} roles
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">Rows</span>
            <Select
              value={String(rowsPerPage)}
              onValueChange={(value) => {
                setRowsPerPage(Number(value));
                setPage(0);
              }}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-general-background">
                {[10, 20, 50].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-muted-foreground min-w-24 text-center text-sm">
            Page {totalPages ? page + 1 : 0} of {totalPages}
          </div>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page === 0 || rolesQuery.isFetching}
              onClick={() => setPage((current) => Math.max(current - 1, 0))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page + 1 >= totalPages || rolesQuery.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <RoleFormDialog
          key={editingRole?.id ?? "create-role"}
          open={isFormOpen}
          role={editingRole}
          onOpenChange={setIsFormOpen}
        />
      )}

      <Dialog open={Boolean(roleToDelete)} onOpenChange={(open) => !open && setRoleToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete role?</DialogTitle>
            <DialogDescription>
              This action will delete{" "}
              <span className="font-medium text-foreground">{roleToDelete?.name}</span>. Make sure
              this role is no longer needed before continuing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRoleToDelete(null)}
              disabled={mutations.remove.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!roleToDelete || mutations.remove.isPending}
              onClick={() => {
                if (!roleToDelete) return;

                mutations.remove.mutate(roleToDelete.id, {
                  onSuccess: () => setRoleToDelete(null),
                });
              }}
            >
              {mutations.remove.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
