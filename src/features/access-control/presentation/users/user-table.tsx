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
import { formatDate } from "@/lib";

import type { UserAccount } from "../../domain/user-account";
import { UserFormDialog } from "./user-form-dialog";
import { useUserAccountMutations } from "./user-account.mutations";
import { useUserAccounts } from "./user-account.queries";

type UserSortKey = "fullName" | "user" | "role" | "status" | "lastLoggedIn";
type UserSortDirection = "ASC" | "DESC";
type UserSortState = { key: UserSortKey; direction: UserSortDirection } | null;

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: UserSortKey;
  sort: UserSortState;
  onSort: (sortKey: UserSortKey) => void;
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

export interface UserActionPermissions {
  readonly create: boolean;
  readonly update: boolean;
  readonly remove: boolean;
  readonly toggleStatus: boolean;
}

export function UserTable({ permissions }: { permissions: UserActionPermissions }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState<UserSortState>(null);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserAccount | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const params = useMemo(
    () => ({
      search,
      pageIndex: page,
      pageSize: rowsPerPage,
      ...(sort
        ? { sort: { field: sort.key, direction: sort.direction.toLowerCase() as "asc" | "desc" } }
        : {}),
    }),
    [page, rowsPerPage, search, sort]
  );
  const usersQuery = useUserAccounts(params);
  const mutations = useUserAccountMutations();
  const users = usersQuery.data?.items ?? [];
  const totalPages = usersQuery.data?.totalPages ?? 0;
  const totalElements = usersQuery.data?.totalItems ?? 0;
  const startItem = totalElements === 0 ? 0 : page * rowsPerPage + 1;
  const endItem = Math.min((page + 1) * rowsPerPage, totalElements);

  const handleSort = (sortKey: UserSortKey) => {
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
    <div className="bg-card rounded-xl border">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="relative min-w-64 flex-1">
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Search users"
            className="pr-9"
          />
          <Search className="text-muted-foreground absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
        </div>
        {permissions.create && (
          <Button
            onClick={() => {
              setEditingUser(null);
              setIsFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        )}
      </div>

      <div className="overflow-hidden border-t">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortHeader label="Full Name" sortKey="fullName" sort={sort} onSort={handleSort} />
              </TableHead>
              <TableHead>
                <SortHeader label="Username" sortKey="user" sort={sort} onSort={handleSort} />
              </TableHead>
              <TableHead>
                <SortHeader label="Role" sortKey="role" sort={sort} onSort={handleSort} />
              </TableHead>
              <TableHead>Login</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>
                <SortHeader label="Status" sortKey="status" sort={sort} onSort={handleSort} />
              </TableHead>
              <TableHead>
                <SortHeader
                  label="Last Login"
                  sortKey="lastLoggedIn"
                  sort={sort}
                  onSort={handleSort}
                />
              </TableHead>
              <TableHead className="w-32 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isFetching ? (
              <TableRow>
                <TableCell colSpan={8} className="h-48 text-center">
                  <div className="text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading users...
                  </div>
                </TableCell>
              </TableRow>
            ) : users.length ? (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.fullName || "-"}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.roleName || "-"}</TableCell>
                  <TableCell>{user.loginMethod || "-"}</TableCell>
                  <TableCell>{user.email || "-"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={user.status === "ACTIVE" || user.enabled ? "default" : "secondary"}
                    >
                      {user.status || (user.enabled ? "ACTIVE" : "INACTIVE")}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(user.lastLoggedInAt)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {permissions.update && (
                        <Button
                          aria-label="Edit user"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => {
                            setEditingUser(user);
                            setIsFormOpen(true);
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      )}
                      {permissions.toggleStatus && (
                        <Button
                          aria-label="Toggle user status"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => mutations.toggleStatus.mutate(user.id)}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                      )}
                      {permissions.remove && (
                        <Button
                          aria-label="Delete user"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setUserToDelete(user)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="text-muted-foreground h-48 text-center">
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4">
        <div className="text-muted-foreground text-sm">
          Showing {startItem}-{endItem} of {totalElements} users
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
              disabled={page === 0 || usersQuery.isFetching}
              onClick={() => setPage((current) => Math.max(current - 1, 0))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page + 1 >= totalPages || usersQuery.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <UserFormDialog
          key={editingUser?.id ?? "create-user"}
          open={isFormOpen}
          user={editingUser}
          onOpenChange={setIsFormOpen}
        />
      )}

      <Dialog open={Boolean(userToDelete)} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete user?</DialogTitle>
            <DialogDescription>
              This action will delete{" "}
              <span className="text-foreground font-medium">
                {userToDelete?.fullName || userToDelete?.username}
              </span>
              . Make sure this account is no longer needed before continuing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setUserToDelete(null)}
              disabled={mutations.remove.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!userToDelete || mutations.remove.isPending}
              onClick={async () => {
                if (!userToDelete) return;

                await mutations.remove.mutateAsync(userToDelete.id);
                setUserToDelete(null);
              }}
            >
              {mutations.remove.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
