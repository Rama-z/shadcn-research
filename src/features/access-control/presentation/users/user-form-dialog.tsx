import { useMemo, useState } from "react";
import { Eye, EyeOff, Loader2, Save } from "lucide-react";

import { Button } from "@/components/atoms/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SaveUserAccountCommand } from "../../domain/repositories/user-account.repository";
import type { UserAccount } from "../../domain/user-account";
import { useUserAccountMutations } from "./user-account.mutations";
import { useAssignableRoles } from "./user-account.queries";

type UserFormDialogProps = {
  open: boolean;
  user?: UserAccount | null;
  onOpenChange: (open: boolean) => void;
};

const PASSWORD_SPECIAL_CHARACTERS = "~`!@#$%^&*()_+={[}]|:;'<,>.?/\"";

const PASSWORD_RULES = [
  {
    label: "8 to 16 characters",
    test: (value: string) => value.length >= 8 && value.length <= 16,
  },
  {
    label: "At least one digit",
    test: (value: string) => /\d/.test(value),
  },
  {
    label: "At least one lowercase character",
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    label: "At least one uppercase character",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "At least one special character: ~`!@#$%^&*()_+={[}]|:;'<,>.?/\"",
    test: (value: string) =>
      Array.from(value).some((character) => PASSWORD_SPECIAL_CHARACTERS.includes(character)),
  },
];

export function UserFormDialog({ open, user, onOpenChange }: UserFormDialogProps) {
  const isEdit = Boolean(user?.id);
  const [loginMethod, setLoginMethod] = useState<"LDAP" | "LOCAL">(
    user?.loginMethod === "LOCAL" ? "LOCAL" : "LDAP"
  );
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [organization, setOrganization] = useState(user?.organization ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [position, setPosition] = useState(user?.position ?? "");
  const [roleId, setRoleId] = useState("");
  const [roleSearch, setRoleSearch] = useState("");

  const rolesQuery = useAssignableRoles();
  const mutations = useUserAccountMutations();

  const roleOptions = useMemo(() => rolesQuery.data?.items ?? [], [rolesQuery.data]);
  const filteredRoleOptions = useMemo(() => {
    const keyword = roleSearch.trim().toLowerCase();

    if (!keyword) return roleOptions;

    return roleOptions.filter(
      (role) =>
        role.name.toLowerCase().includes(keyword) ||
        role.description?.toLowerCase().includes(keyword)
    );
  }, [roleOptions, roleSearch]);
  const matchedRoleId = roleOptions.find((role) => role.name === user?.roleName)?.id;
  const selectedRoleId = roleId || (matchedRoleId ? String(matchedRoleId) : "");
  const passwordErrors = useMemo(
    () => PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.label),
    [password]
  );

  const isPending = mutations.create.isPending || mutations.update.isPending;
  const roleNumber = Number(selectedRoleId);
  const isLocalLogin = loginMethod === "LOCAL";
  const passwordValue = password.trim();
  const isPasswordValid = passwordErrors.length === 0;
  const canSubmitPassword =
    !isLocalLogin ||
    (isEdit ? !passwordValue || isPasswordValid : Boolean(passwordValue) && isPasswordValid);
  const canSubmit =
    fullName.trim() &&
    username.trim() &&
    Number.isFinite(roleNumber) &&
    roleNumber > 0 &&
    canSubmitPassword;

  const handleSubmit = async () => {
    const command: SaveUserAccountCommand = {
      fullName: fullName.trim(),
      username: username.trim(),
      password: isLocalLogin && passwordValue ? passwordValue : undefined,
      roleId: roleNumber,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      loginMethod,
      organization: organization.trim() || undefined,
      department: department.trim() || undefined,
      position: position.trim() || undefined,
    };

    if (isEdit && user?.id) {
      await mutations.update.mutateAsync({ id: user.id, command });
    } else {
      await mutations.create.mutateAsync(command);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit User" : "Create User"}</DialogTitle>
          <DialogDescription>
            Assign a user to a role from the Swagger user service.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Login method</Label>
            <Select
              value={loginMethod}
              onValueChange={(value) => setLoginMethod(value as "LDAP" | "LOCAL")}
            >
              <SelectTrigger className="bg-general-background w-full max-w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-general-background w-64">
                <SelectItem value="LDAP">LDAP</SelectItem>
                <SelectItem value="LOCAL">LOCAL</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Role</Label>
            <Select value={selectedRoleId} onValueChange={setRoleId}>
              <SelectTrigger className="bg-general-background w-full max-w-72">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent className="bg-general-background w-72">
                <div className="p-2">
                  <Input
                    value={roleSearch}
                    onChange={(event) => setRoleSearch(event.target.value)}
                    onKeyDown={(event) => event.stopPropagation()}
                    placeholder="Search role"
                    className="bg-general-background h-8"
                  />
                </div>
                {filteredRoleOptions.length ? (
                  filteredRoleOptions.map((role) => (
                    <SelectItem key={role.id} value={String(role.id)} title={role.name}>
                      <span className="block max-w-56 truncate">{role.name}</span>
                    </SelectItem>
                  ))
                ) : (
                  <div className="text-muted-foreground px-3 py-2 text-sm">No roles found</div>
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="full-name">Full name</Label>
            <Input
              id="full-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={isEdit}
            />
          </div>
          {isLocalLogin && (
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="password">Password{isEdit ? " (optional)" : ""}</Label>
              <div className="relative max-w-md">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isEdit ? "Leave blank to keep current password" : undefined}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {isEdit && !passwordValue && (
                <p className="text-muted-foreground text-xs">
                  Leave blank if you do not want to change this user's password.
                </p>
              )}
              {(!isEdit || passwordValue) && (
                <div className="text-muted-foreground grid gap-1 text-xs">
                  {PASSWORD_RULES.map((rule) => {
                    const isValid = rule.test(password);

                    return (
                      <p key={rule.label} className={isValid ? "text-emerald-600" : undefined}>
                        {isValid ? "✓" : "•"} {rule.label}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="organization">Organization</Label>
            <Input
              id="organization"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            />
          </div>
          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor="position">Position</Label>
            <Input
              id="position"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
