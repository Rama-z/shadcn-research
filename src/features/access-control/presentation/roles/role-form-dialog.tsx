import { useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";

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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { SaveRoleCommand } from "../../domain/repositories/role.repository";
import type { Role } from "../../domain/role";
import { useRoleMutations } from "./role.mutations";
import { useFeatureGroups, useRoleFeatureGrants } from "./role.queries";

type RoleFormDialogProps = {
  open: boolean;
  role?: Role | null;
  onOpenChange: (open: boolean) => void;
};

const ROLE_NAME_MAX_LENGTH = 50;

export function RoleFormDialog({ open, role, onOpenChange }: RoleFormDialogProps) {
  const isEdit = Boolean(role?.id);
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [companyType, setCompanyType] = useState("tritronik");
  const [isActive, setIsActive] = useState(role?.active ?? true);
  const [manualFeaturesId, setManualFeaturesId] = useState<number[] | null>(null);

  const featureGroupsQuery = useFeatureGroups();
  const roleFeaturesQuery = useRoleFeatureGrants(role?.id);
  const mutations = useRoleMutations();

  const groupedFeatures = featureGroupsQuery.data ?? [];

  const grantedFeatureIds = useMemo(
    () =>
      isEdit
        ? (roleFeaturesQuery.data ?? [])
            .filter((feature) => feature.granted)
            .map((feature) => feature.featureId)
        : [],
    [isEdit, roleFeaturesQuery.data]
  );
  const featuresId = manualFeaturesId ?? grantedFeatureIds;

  const isPending = mutations.create.isPending || mutations.update.isPending;

  const toggleFeature = (featureId: number) => {
    setManualFeaturesId((current) => {
      const selectedFeatures = current ?? grantedFeatureIds;

      return selectedFeatures.includes(featureId)
        ? selectedFeatures.filter((selectedId) => selectedId !== featureId)
        : [...selectedFeatures, featureId];
    });
  };

  const handleSubmit = async () => {
    const command: SaveRoleCommand = {
      name: name.trim(),
      description: description.trim() || undefined,
      companyType: companyType.trim() || "tritronik",
      active: isActive,
      featureIds: featuresId,
    };

    if (isEdit && role?.id) {
      await mutations.update.mutateAsync({ id: role.id, command });
    } else {
      await mutations.create.mutateAsync(command);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[88vh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-4xl">
        <DialogHeader className="pr-8">
          <DialogTitle>{isEdit ? "Edit Role" : "Create Role"}</DialogTitle>
          <DialogDescription>
            Configure a role and attach feature permissions from the user-management service.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto pr-2">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                maxLength={ROLE_NAME_MAX_LENGTH}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Network Admin"
              />
              <p className="text-muted-foreground text-xs">
                {name.length}/{ROLE_NAME_MAX_LENGTH} characters
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company-type">Company type</Label>
              <Input
                id="company-type"
                value={companyType}
                onChange={(event) => setCompanyType(event.target.value)}
                placeholder="tritronik"
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="role-description">Description</Label>
              <Input
                id="role-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Allowed to manage users and roles"
              />
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <Checkbox
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(Boolean(checked))}
              />
              Active role
            </label>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Features</h3>
              <p className="text-muted-foreground text-sm">
                Select the feature access granted to this role.
              </p>
            </div>
            <Badge variant="secondary">{featuresId.length} selected</Badge>
          </div>

          <div className="grid max-h-[42vh] gap-3 overflow-y-auto rounded-lg border p-3 md:grid-cols-2">
            {groupedFeatures.map((group) => (
              <div key={group.category} className="bg-muted/20 rounded-lg border p-4">
                <div className="mb-3 text-sm font-semibold">{group.category}</div>
                <div className="grid gap-2">
                  {group.features.map((feature) => (
                    <label key={feature.id} className="flex items-start gap-2 text-sm">
                      <Checkbox
                        checked={featuresId.includes(feature.id)}
                        onCheckedChange={() => toggleFeature(feature.id)}
                      />
                      <span className="grid gap-0.5">
                        <span>{feature.name}</span>
                        {feature.description && (
                          <span className="text-muted-foreground text-xs">
                            {feature.description}
                          </span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {featureGroupsQuery.isError && (
            <div className="text-destructive flex items-center justify-between gap-3 text-sm">
              <span>Feature Catalog unavailable. Saving is disabled.</span>
              <Button variant="outline" size="sm" onClick={() => void featureGroupsQuery.refetch()}>
                Retry
              </Button>
            </div>
          )}

          {(featureGroupsQuery.isLoading || roleFeaturesQuery.isFetching) && (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading feature access...
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              !name.trim() ||
              !featuresId.length ||
              isPending ||
              featureGroupsQuery.isLoading ||
              featureGroupsQuery.isError
            }
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
