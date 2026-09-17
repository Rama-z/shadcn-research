import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpDown, CheckCircle2, Database, Loader2, Search } from "lucide-react";

import { Button } from "@/components/atoms/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Feature } from "../../domain/feature";
import {
  diagnoseLocalFeatureMapping,
  LOCAL_PROJECT_FEATURES,
} from "../../domain/local-feature-registry";
import { useFeatureGroups } from "../roles/role.queries";

const localMatchFor = (feature: Feature) => diagnoseLocalFeatureMapping(feature);
type SortDirection = "asc" | "desc";
type BackendSortKey = "id" | "name" | "description" | "category" | "mapping";
type LocalSortKey = "featureKey" | "featureName" | "description" | "category" | "status";

const compare = (left: string | number | undefined, right: string | number | undefined) =>
  typeof left === "number" && typeof right === "number"
    ? left - right
    : String(left ?? "").localeCompare(String(right ?? ""), undefined, {
        numeric: true,
        sensitivity: "base",
      });

function SortHeader<T extends string>({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: T;
  activeKey: T;
  direction: SortDirection;
  onSort: (key: T) => void;
}) {
  return (
    <Button variant="ghost" size="sm" className="-ml-3" onClick={() => onSort(sortKey)}>
      {label}
      <ArrowUpDown className={activeKey === sortKey ? "h-3.5 w-3.5" : "h-3.5 w-3.5 opacity-45"} />
      {activeKey === sortKey && <span className="text-[11px] uppercase">{direction}</span>}
    </Button>
  );
}

export function FeatureManagementPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [backendSort, setBackendSort] = useState<{ key: BackendSortKey; direction: SortDirection }>(
    {
      key: "id",
      direction: "asc",
    }
  );
  const [localSort, setLocalSort] = useState<{ key: LocalSortKey; direction: SortDirection }>({
    key: "featureKey",
    direction: "asc",
  });
  const featureQuery = useFeatureGroups();
  const backendFeatures = useMemo(
    () => featureQuery.data?.flatMap((group) => group.features) ?? [],
    [featureQuery.data]
  );
  const categories = useMemo(
    () => ["All", ...new Set(backendFeatures.map((feature) => feature.category))],
    [backendFeatures]
  );
  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return backendFeatures
      .filter(
        (feature) =>
          (category === "All" || feature.category === category) &&
          (!keyword ||
            String(feature.id).includes(keyword) ||
            feature.name.toLowerCase().includes(keyword) ||
            feature.key?.toLowerCase().includes(keyword) ||
            feature.description?.toLowerCase().includes(keyword))
      )
      .sort((left, right) => {
        const leftValue =
          backendSort.key === "mapping" ? localMatchFor(left)?.featureKey : left[backendSort.key];
        const rightValue =
          backendSort.key === "mapping" ? localMatchFor(right)?.featureKey : right[backendSort.key];
        return compare(leftValue, rightValue) * (backendSort.direction === "asc" ? 1 : -1);
      });
  }, [backendFeatures, backendSort, category, search]);
  const mappedKeys = new Set(
    backendFeatures.map((feature) => localMatchFor(feature)?.featureKey).filter(Boolean)
  );
  const unmatchedBackend = backendFeatures.filter((feature) => !localMatchFor(feature)).length;
  const missingLocal = LOCAL_PROJECT_FEATURES.filter(
    (feature) => !mappedKeys.has(feature.featureKey)
  ).length;
  const sortedLocal = [...LOCAL_PROJECT_FEATURES].sort((left, right) => {
    const leftValue =
      localSort.key === "status" ? Number(mappedKeys.has(left.featureKey)) : left[localSort.key];
    const rightValue =
      localSort.key === "status" ? Number(mappedKeys.has(right.featureKey)) : right[localSort.key];
    return compare(leftValue, rightValue) * (localSort.direction === "asc" ? 1 : -1);
  });
  const sortBackend = (key: BackendSortKey) =>
    setBackendSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  const sortLocal = (key: LocalSortKey) =>
    setLocalSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Feature Management</h1>
        <p className="text-muted-foreground mt-1">
          Backend Feature Catalog with diagnostic-only local capability mapping.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {[
          ["Backend registered", backendFeatures.length],
          ["Local project features", LOCAL_PROJECT_FEATURES.length],
          ["Backend not matched", unmatchedBackend],
          ["Local missing in backend", missingLocal],
        ].map(([label, value]) => (
          <div key={label} className="bg-card rounded-xl border p-5">
            <div className="text-muted-foreground text-sm">{label}</div>
            <div className="mt-2 text-3xl font-semibold">{value}</div>
          </div>
        ))}
      </div>
      <div className="bg-card rounded-xl border">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Database className="text-muted-foreground h-4 w-4" />
              <div>
                <h2 className="font-semibold">Backend Feature List</h2>
                <p className="text-muted-foreground text-sm">
                  Backend IDs remain the source of truth for grants.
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
            {categories.map((value) => (
              <Button
                key={value}
                size="sm"
                variant={category === value ? "default" : "outline"}
                onClick={() => setCategory(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden border-t">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <SortHeader
                    label="ID"
                    sortKey="id"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={sortBackend}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Backend Feature"
                    sortKey="name"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={sortBackend}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Description"
                    sortKey="description"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={sortBackend}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Category"
                    sortKey="category"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={sortBackend}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Local diagnostic"
                    sortKey="mapping"
                    activeKey={backendSort.key}
                    direction={backendSort.direction}
                    onSort={sortBackend}
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {featureQuery.isFetching ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                    Loading backend features...
                  </TableCell>
                </TableRow>
              ) : featureQuery.isError ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-destructive h-48 text-center">
                    Failed to load backend features.
                  </TableCell>
                </TableRow>
              ) : filtered.length ? (
                filtered.map((feature) => {
                  const match = localMatchFor(feature);
                  return (
                    <TableRow key={feature.id} className={match ? undefined : "bg-amber-500/5"}>
                      <TableCell>{feature.id}</TableCell>
                      <TableCell className="font-medium">{feature.name}</TableCell>
                      <TableCell>{feature.description ?? "-"}</TableCell>
                      <TableCell>{feature.category}</TableCell>
                      <TableCell>
                        {match ? (
                          <div className="flex items-center gap-2">
                            <code className="bg-muted rounded px-2 py-1 text-xs">
                              {match.featureKey}
                            </code>
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3" />
                              Matched
                            </Badge>
                          </div>
                        ) : (
                          <Badge variant="warning">
                            <AlertTriangle className="h-3 w-3" />
                            Not mapped
                          </Badge>
                        )}
                      </TableCell>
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
        <div className="p-5">
          <h2 className="font-semibold">Local Project Feature Registry</h2>
          <p className="text-muted-foreground text-sm">
            Display metadata only; its IDs are never used for Feature Grants.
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
                    onSort={sortLocal}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Feature Name"
                    sortKey="featureName"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={sortLocal}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Description"
                    sortKey="description"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={sortLocal}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Category"
                    sortKey="category"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={sortLocal}
                  />
                </TableHead>
                <TableHead>
                  <SortHeader
                    label="Backend Status"
                    sortKey="status"
                    activeKey={localSort.key}
                    direction={localSort.direction}
                    onSort={sortLocal}
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedLocal.map((feature) => {
                const matched = mappedKeys.has(feature.featureKey);
                return (
                  <TableRow
                    key={feature.featureKey}
                    className={matched ? undefined : "bg-amber-500/5"}
                  >
                    <TableCell>
                      <code className="bg-muted rounded px-2 py-1 text-xs">
                        {feature.featureKey}
                      </code>
                    </TableCell>
                    <TableCell className="font-medium">{feature.featureName}</TableCell>
                    <TableCell>{feature.description ?? "-"}</TableCell>
                    <TableCell>{feature.category}</TableCell>
                    <TableCell>
                      <Badge variant={matched ? "success" : "warning"}>
                        {matched ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {matched ? "Matched" : "Missing in backend"}
                      </Badge>
                    </TableCell>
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
