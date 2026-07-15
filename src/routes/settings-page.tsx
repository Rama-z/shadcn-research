import { useMemo, useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";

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
import {
  useUserProfile,
  useUserProfileMutations,
} from "@/features/access-control/access-control.hooks";
import type { UserDto } from "@/features/access-control/access-control.types";
import { hasFeature } from "@/lib/auth";
import { useAuthStore } from "@/store/auth-store";

const getStoredUserValue = (value: unknown) => (typeof value === "string" ? value : "");

type ProfileFormProps = {
  profile: UserDto;
  canUpdateProfile: boolean;
};

function ProfileForm({ profile, canUpdateProfile }: ProfileFormProps) {
  const profileMutations = useUserProfileMutations();
  const isSaving = profileMutations.update.isPending;

  const [fullName, setFullName] = useState(profile.fullName ?? "");
  const [email, setEmail] = useState(profile.email ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [organization, setOrganization] = useState(profile.organization ?? "");
  const [department, setDepartment] = useState(profile.department ?? "");
  const [position, setPosition] = useState(profile.position ?? "");

  const resetForm = () => {
    setFullName(profile.fullName ?? "");
    setEmail(profile.email ?? "");
    setPhone(profile.phone ?? "");
    setOrganization(profile.organization ?? "");
    setDepartment(profile.department ?? "");
    setPosition(profile.position ?? "");
  };

  const isDirty =
    fullName !== (profile.fullName ?? "") ||
    email !== (profile.email ?? "") ||
    phone !== (profile.phone ?? "") ||
    organization !== (profile.organization ?? "") ||
    department !== (profile.department ?? "") ||
    position !== (profile.position ?? "");

  const handleSubmit = async () => {
    if (!canUpdateProfile) {
      return;
    }

    try {
      await profileMutations.update.mutateAsync({
        fullName: fullName.trim(),
        username: profile.username,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        loginMethod: profile.loginMethod,
        organization: organization.trim() || undefined,
        department: department.trim() || undefined,
        position: position.trim() || undefined,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    }
  };

  return (
    <Card className="max-w-4xl">
      <CardHeader>
        <CardTitle className="text-base">Profile</CardTitle>
        <CardDescription>
          {canUpdateProfile
            ? "Update your personal information from the user-management service."
            : "You can view this profile, but your role does not include UPDATE_PROFILE."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Login method</Label>
            <Select value={profile.loginMethod ?? "LDAP"} disabled>
              <SelectTrigger className="w-full max-w-64 bg-general-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="w-64 bg-general-background">
                <SelectItem value="LDAP">LDAP</SelectItem>
                <SelectItem value="LOCAL">LOCAL</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-role">Role</Label>
            <Input id="settings-role" value={profile.role ?? "-"} disabled />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-full-name">Full name</Label>
            <Input
              id="settings-full-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-username">Username</Label>
            <Input id="settings-username" value={profile.username ?? ""} disabled />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-email">Email</Label>
            <Input
              id="settings-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-phone">Phone</Label>
            <Input
              id="settings-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-organization">Organization</Label>
            <Input
              id="settings-organization"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="settings-department">Department</Label>
            <Input
              id="settings-department"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>

          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor="settings-position">Position</Label>
            <Input
              id="settings-position"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
              disabled={!canUpdateProfile || isSaving}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={resetForm}
            disabled={!canUpdateProfile || isSaving || !isDirty}
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!canUpdateProfile || isSaving || !isDirty || !fullName.trim()}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsPage() {
  const { user } = useAuthStore();
  const profileQuery = useUserProfile();
  const profile = useMemo<UserDto>(() => {
    const apiProfile = profileQuery.data?.data;

    if (apiProfile) {
      return apiProfile;
    }

    return {
      id: getStoredUserValue(user?.id),
      fullName: user?.fullName ?? user?.fullname,
      username: user?.username ?? "",
      email: user?.email,
      organization: getStoredUserValue(user?.organization),
      department: getStoredUserValue(user?.department),
      position: getStoredUserValue(user?.position),
      role: user?.role,
      phone: getStoredUserValue(user?.phone),
      status: getStoredUserValue(user?.status),
      loginMethod: user?.loginMethod,
      pictUrl: getStoredUserValue(user?.pictUrl),
    };
  }, [profileQuery.data?.data, user]);

  const canUpdateProfile = hasFeature("UPDATE_PROFILE", user);

  if (profileQuery.isLoading && !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-5 w-72" />
        </div>
        <Card className="max-w-4xl">
          <CardHeader>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="mt-1 text-muted-foreground">Manage your account and profile details.</p>
        </div>
        <Badge variant={canUpdateProfile ? "success" : "secondary"}>
          {canUpdateProfile ? "Editable Profile" : "Read Only Profile"}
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
        canUpdateProfile={canUpdateProfile}
      />
    </div>
  );
}
