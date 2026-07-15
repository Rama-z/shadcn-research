import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpDown, CheckCircle2, Database, Loader2, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/atoms/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  findLocalProjectFeature,
  LOCAL_PROJECT_FEATURES,
} from "@/features/access-control/access-control.constants";
import { useGroupedFeatures } from "@/features/access-control/access-control.hooks";
import type { FeatureResponse, LocalFeature } from "@/features/access-control/access-control.types";

type SortDirection = "asc" | "desc";
type BackendFeatureSortKey = "id" | "featureName" | "description" | "category" | "localMapping";
type LocalFeatureSortKey =
  | "featureKey"
  | "featureName"
  | "description"
  | "category"
  | "backendStatus";

type BackendFeatureCandidate = FeatureResponse & {
  featureKey?: string | null;
  feature_key?: string | null;
  name?: string | null;
};

const getMatchedLocalFeature = (feature: FeatureResponse) => {
  const backendFeature = feature as BackendFeatureCandidate;

  return findLocalProjectFeature({
    featureKey: backendFeature.featureKey ?? backendFeature.feature_key,
    featureName: feature.featureName,
    name: backendFeature.name ?? feature.featureName,
  });
};

const compareValues = (
  left: string | number | null | undefined,
  right: string | number | null | undefined
) => {
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left ?? "").localeCompare(String(right ?? ""), undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

function SortHeader<TSortKey extends string>({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: TSortKey;
  activeKey: TSortKey;
  direction: SortDirection;
  onSort: (sortKey: TSortKey) => void;
}) {
  const isActive = activeKey === sortKey;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1.5 px-2"
      onClick={() => onSort(sortKey)}
    >
      {label}
      <ArrowUpDown className={`h-3.5 w-3.5 ${isActive ? "opacity-100" : "opacity-45"}`} />
      {isActive && <span className="text-muted-foreground text-[11px] uppercase">{direction}</span>}
    </Button>
  );
}

export function FeatureManagementPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [backendSort, setBackendSort] = useState<{
    key: BackendFeatureSortKey;
    direction: SortDirection;
  }>({ key: "id", direction: "asc" });
  const [localSort, setLocalSort] = useState<{
    key: LocalFeatureSortKey;
    direction: SortDirection;
  }>({ key: "featureKey", direction: "asc" });
  const { data: groupedFeaturesResponse, isError, isFetching } = useGroupedFeatures();

  const backendFeatures = useMemo(() => {
    return (
      groupedFeaturesResponse?.data?.flatMap((group) =>
        group.features.map((feature) => ({
          ...feature,
          category: feature.category || group.category,
        }))
      ) ?? []
    );
  }, [groupedFeaturesResponse?.data]);

  const backendLocalFeatureKeySet = useMemo(() => {
    return new Set(
      backendFeatures
        .map((feature) => getMatchedLocalFeature(feature)?.featureKey)
        .filter((featureKey): featureKey is string => Boolean(featureKey))
    );
  }, [backendFeatures]);

  const filteredFeatures = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return backendFeatures
      .filter((feature) => {
        const matchedLocalFeature = getMatchedLocalFeature(feature);
        const inCategory = activeCategory === "All" || feature.category === activeCategory;
        const inSearch =
          !keyword ||
          String(feature.id).includes(keyword) ||
          feature.featureName.toLowerCase().includes(keyword) ||
          matchedLocalFeature?.featureKey.toLowerCase().includes(keyword) ||
          feature.category?.toLowerCase().includes(keyword) ||
          feature.description?.toLowerCase().includes(keyword);

        return inCategory && inSearch;
      })
      .sort((left, right) => {
        const leftLocalFeature = getMatchedLocalFeature(left);
        const rightLocalFeature = getMatchedLocalFeature(right);
        const directionMultiplier = backendSort.direction === "asc" ? 1 : -1;

        const result = (() => {
          switch (backendSort.key) {
            case "id":
              return compareValues(left.id, right.id);
            case "featureName":
              return compareValues(left.featureName, right.featureName);
            case "description":
              return compareValues(left.description, right.description);
            case "category":
              return compareValues(left.category, right.category);
            case "localMapping":
              return compareValues(leftLocalFeature?.featureKey, rightLocalFeature?.featureKey);
          }
        })();

        return result * directionMultiplier;
      });
  }, [activeCategory, backendFeatures, backendSort, search]);

  const sortedLocalFeatures = useMemo(() => {
    return [...LOCAL_PROJECT_FEATURES].sort((left, right) => {
      const directionMultiplier = localSort.direction === "asc" ? 1 : -1;
      const result = (() => {
        if (localSort.key === "backendStatus") {
          return compareValues(
            Number(backendLocalFeatureKeySet.has(left.featureKey)),
            Number(backendLocalFeatureKeySet.has(right.featureKey))
          );
        }

        return compareValues(left[localSort.key], right[localSort.key]);
      })();

      return result * directionMultiplier;
    });
  }, [backendLocalFeatureKeySet, localSort]);

  const backendCategories = useMemo(
    () =>
      Array.from(
        new Set(backendFeatures.map((feature) => feature.category).filter(Boolean))
      ) as string[],
    [backendFeatures]
  );

  const registeredProjectFeatureCount = useMemo(() => {
    return backendFeatures.filter((feature) => getMatchedLocalFeature(feature)).length;
  }, [backendFeatures]);

  const unmatchedBackendFeatureCount = backendFeatures.length - registeredProjectFeatureCount;
  const missingLocalFeatureCount = useMemo(() => {
    return LOCAL_PROJECT_FEATURES.filter(
      (feature) => !backendLocalFeatureKeySet.has(feature.featureKey)
    ).length;
  }, [backendLocalFeatureKeySet]);

  const renderProjectFeatureCell = (feature: FeatureResponse) => {
    const matchedLocalFeature = getMatchedLocalFeature(feature);

    if (!matchedLocalFeature) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning" className="gap-1.5">
            <AlertTriangle className="h-3 w-3" />
            Not matched
          </Badge>
          <span className="text-muted-foreground text-xs">Not in local registry</span>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        <code className="bg-muted rounded px-2 py-1 text-xs">{matchedLocalFeature.featureKey}</code>
        <Badge variant="success" className="gap-1.5">
          <CheckCircle2 className="h-3 w-3" />
          {matchedLocalFeature.action}
        </Badge>
      </div>
    );
  };

  const renderBackendRegistryCell = (feature: LocalFeature) => {
    const isMatched = backendLocalFeatureKeySet.has(feature.featureKey);

    if (!isMatched) {
      return (
        <Badge variant="warning" className="gap-1.5">
          <AlertTriangle className="h-3 w-3" />
          Missing in backend
        </Badge>
      );
    }

    return (
      <Badge variant="success" className="gap-1.5">
        <CheckCircle2 className="h-3 w-3" />
        Matched
      </Badge>
    );
  };

  const handleBackendSort = (key: BackendFeatureSortKey) => {
    setBackendSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleLocalSort = (key: LocalFeatureSortKey) => {
    setLocalSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Feature Management</h1>
        <p className="text-muted-foreground mt-1">
          Registered backend features from the user-management service.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="bg-card rounded-xl border p-5">
          <div className="text-muted-foreground text-sm">Backend registered</div>
          <div className="mt-2 text-3xl font-semibold">{backendFeatures.length}</div>
        </div>
        <div className="bg-card rounded-xl border p-5">
          <div className="text-muted-foreground text-sm">Local project features</div>
          <div className="mt-2 text-3xl font-semibold">{LOCAL_PROJECT_FEATURES.length}</div>
        </div>
        <div className="bg-card rounded-xl border p-5">
          <div className="text-muted-foreground text-sm">Backend not matched</div>
          <div className="mt-2 text-3xl font-semibold text-amber-600">
            {unmatchedBackendFeatureCount}
          </div>
        </div>
        <div className="bg-card rounded-xl border p-5">
          <div className="text-muted-foreground text-sm">Local missing in backend</div>
          <div className="mt-2 text-3xl font-semibold text-amber-600">
            {missingLocalFeatureCount}
          </div>
        </div>
      </div>

      <div className="bg-card rounded-xl border">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="bg-muted flex h-9 w-9 items-center justify-center rounded-lg">
                <Database className="text-muted-foreground h-4 w-4" />
              </div>
              <div>
                <h2 className="font-semibold">Backend Feature List</h2>
                <p className="text-muted-foreground text-sm">
                  Source: <code>/user/api/v1/features/grouped</code>
                </p>
              </div>
            </div>
            <div className="relative min-w-64">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search feature"
                className="pr-9"
              />
              <Search className="text-muted-foreground absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {["All", ...backendCategories].map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-md border px-3 py-1.5 text-sm transition ${
                  activeCategory === category
                    ? "bg-general-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden border-t">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">
                  <SortHeader
                    label="ID"
                    sortKey="id"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={handleBackendSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Backend Feature"
                    sortKey="featureName"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={handleBackendSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Description"
                    sortKey="description"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={handleBackendSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Category"
                    sortKey="category"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={handleBackendSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Local Project Mapping"
                    sortKey="localMapping"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={handleBackendSort}
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isFetching ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center">
                    <div className="text-muted-foreground flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading backend features...
                    </div>
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-destructive h-48 text-center">
                    Failed to load backend features.
                  </TableCell>
                </TableRow>
              ) : filteredFeatures.length ? (
                filteredFeatures.map((feature) => {
                  const isMatched = Boolean(getMatchedLocalFeature(feature));

                  return (
                    <TableRow key={feature.id} className={!isMatched ? "bg-amber-500/5" : undefined}>
                      <TableCell>{feature.id}</TableCell>
                      <TableCell className="font-medium">{feature.featureName}</TableCell>
                      <TableCell className="max-w-80 truncate">
                        {feature.description || <span className="text-muted-foreground">[NULL]</span>}
                      </TableCell>
                      <TableCell>{feature.category || "-"}</TableCell>
                      <TableCell>{renderProjectFeatureCell(feature)}</TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-48 text-center">
                    No backend features found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="bg-card rounded-xl border">
        <div className="flex flex-col gap-2 p-5">
          <h2 className="font-semibold">Local Project Feature Registry</h2>
          <p className="text-muted-foreground text-sm">
            This hardcoded registry is the feature list owned by this frontend project.
          </p>
        </div>
        <div className="overflow-hidden border-t">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <SortHeader
                    label="Feature Key"
                    sortKey="featureKey"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={handleLocalSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Feature Name"
                    sortKey="featureName"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={handleLocalSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Description"
                    sortKey="description"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={handleLocalSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Category"
                    sortKey="category"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={handleLocalSort}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Backend Status"
                    sortKey="backendStatus"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={handleLocalSort}
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedLocalFeatures.map((feature: LocalFeature) => {
                const isMatched = backendLocalFeatureKeySet.has(feature.featureKey);

                return (
                  <TableRow
                    key={feature.featureKey}
                    className={!isMatched ? "bg-amber-500/5" : undefined}
                  >
                    <TableCell>
                      <code className="bg-muted rounded px-2 py-1 text-xs">{feature.featureKey}</code>
                    </TableCell>
                    <TableCell className="font-medium">{feature.featureName}</TableCell>
                    <TableCell className="max-w-80 truncate">
                      {feature.description || <span className="text-muted-foreground">[NULL]</span>}
                    </TableCell>
                    <TableCell>{feature.category}</TableCell>
                    <TableCell>{renderBackendRegistryCell(feature)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
