import { useMemo, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";

import { useAuth } from "@/app/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { OwnProfile } from "../../domain/own-profile";
import { useOwnProfileMutation } from "./own-profile.mutations";
import { useOwnProfile } from "./own-profile.queries";

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

function ProfileForm({ profile, canUpdate }: { profile: OwnProfile; canUpdate: boolean }) {
  const update = useOwnProfileMutation();
  const [fullName, setFullName] = useState(profile.fullName ?? "");
  const [email, setEmail] = useState(profile.email ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [organization, setOrganization] = useState(profile.organization ?? "");
  const [department, setDepartment] = useState(profile.department ?? "");
  const [position, setPosition] = useState(profile.position ?? "");

  const reset = () => {
    setFullName(profile.fullName ?? "");
    setEmail(profile.email ?? "");
    setPhone(profile.phone ?? "");
    setOrganization(profile.organization ?? "");
    setDepartment(profile.department ?? "");
    setPosition(profile.position ?? "");
  };
  const dirty =
    fullName !== (profile.fullName ?? "") ||
    email !== (profile.email ?? "") ||
    phone !== (profile.phone ?? "") ||
    organization !== (profile.organization ?? "") ||
    department !== (profile.department ?? "") ||
    position !== (profile.position ?? "");

  const submit = async () => {
    if (!canUpdate) return;
    try {
      await update.mutateAsync({
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        organization: organization.trim() || undefined,
        department: department.trim() || undefined,
        position: position.trim() || undefined,
        pictureUrl: profile.pictureUrl,
      });
    } catch {
      // The mutation adapter owns user feedback.
    }
  };

  return (
    <Card className="max-w-4xl">
      <CardHeader>
        <CardTitle className="text-base">Profile</CardTitle>
        <CardDescription>
          {canUpdate
            ? "Update your personal information from the user-management service."
            : "You can view this profile, but your role does not include UPDATE_PROFILE."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Login method</Label>
            <Select value={profile.loginMethod ?? "LDAP"} disabled>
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
            <Label htmlFor="settings-role">Role</Label>
            <Input id="settings-role" value={profile.roleName ?? "-"} disabled />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="settings-full-name">Full name</Label>
            <Input
              id="settings-full-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={!canUpdate || update.isPending}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="settings-username">Username</Label>
            <Input id="settings-username" value={profile.username} disabled />
          </div>
          {[
            ["email", "Email", email, setEmail, "email"],
            ["phone", "Phone", phone, setPhone],
            ["organization", "Organization", organization, setOrganization],
            ["department", "Department", department, setDepartment],
            ["position", "Position", position, setPosition],
          ].map(([id, label, value, setter, type]) => (
            <div
              key={id as string}
              className={`grid gap-2 ${id === "position" ? "md:col-span-2" : ""}`}
            >
              <Label htmlFor={`settings-${id}`}>{label as string}</Label>
              <Input
                id={`settings-${id}`}
                type={type as string | undefined}
                value={value as string}
                onChange={(event) => (setter as (value: string) => void)(event.target.value)}
                disabled={!canUpdate || update.isPending}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={reset}
            disabled={!canUpdate || update.isPending || !dirty}
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
          <Button
            onClick={submit}
            disabled={!canUpdate || update.isPending || !dirty || !fullName.trim()}
          >
            {update.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsPage() {
  const { principal, hasFeature } = useAuth();
  const profileQuery = useOwnProfile();
  const profile = useMemo<OwnProfile | null>(() => {
    if (profileQuery.data) return profileQuery.data;
    if (!principal) return null;
    return {
      id: text(principal.id) ?? principal.username,
      username: principal.username,
      fullName: principal.fullName ?? principal.fullname,
      email: principal.email,
      phone: text(principal.phone),
      organization: text(principal.organization),
      department: text(principal.department),
      position: text(principal.position),
      pictureUrl: text(principal.pictUrl),
      roleName: principal.role,
      loginMethod: principal.loginMethod === "LOCAL" ? "LOCAL" : "LDAP",
    };
  }, [principal, profileQuery.data]);
  const canUpdate = hasFeature("UPDATE_PROFILE");

  if (!profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-80 max-w-4xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and profile details.</p>
        </div>
        <Badge variant={canUpdate ? "success" : "secondary"}>
          {canUpdate ? "Editable Profile" : "Read Only Profile"}
        </Badge>
      </div>
      <ProfileForm
        key={[
          profile.id,
          profile.fullName,
          profile.email,
          profile.phone,
          profile.organization,
          profile.department,
          profile.position,
        ].join(":")}
        profile={profile}
        canUpdate={canUpdate}
      />
    </div>
  );
}
