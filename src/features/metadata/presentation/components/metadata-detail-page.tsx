import { useNavigate, useParams } from "@tanstack/react-router";
import { ChevronLeft, ListFilter, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useDynamicBreadcrumbStore } from "@/shared/presentation/dynamic-breadcrumb-store";
import { findMetadataSelection } from "../../domain/metadata-catalog";
import type { MetadataGroup, MetadataReference } from "../../domain/metadata-catalog";
import { EMPTY_METADATA_FILTERS } from "../metadata.constants";
import { METADATA_GROUPS } from "../metadata.fixtures";
import { useMetadataCatalog } from "../use-metadata-catalog";
import { MetadataFilterSheet, type MetadataFilters } from "./metadata-filter-sheet";

type MetadataDetailRow = MetadataReference;

const METADATA_DETAIL_ROWS: MetadataDetailRow[] = [
  { id: "detail-1", description: "Cell Availability", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-2", description: "Cell Configuration", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-3", description: "Radio Parameters", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-4", description: "RAN Inventory", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-5", description: "RAN Performance", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-6", description: "Site Configuration", source: "Huawei", field: "4G", type: "PM" },
  {
    id: "detail-7",
    description: "Transport Parameters",
    source: "Huawei",
    field: "4G",
    type: "PM",
  },
  { id: "detail-8", description: "4G Performance", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-9", description: "5G Performance", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-10", description: "DL Throughput", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-11", description: "UL Throughput", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-12", description: "RRC Setup Success", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-13", description: "Handover Success", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-14", description: "Call Drop Rate", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-15", description: "Active Users", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-16", description: "Data Volume", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-17", description: "Latency", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-18", description: "Packet Loss", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-19", description: "PRB Utilization", source: "Huawei", field: "4G", type: "PM" },
  { id: "detail-20", description: "Signal Quality", source: "Huawei", field: "4G", type: "PM" },
  {
    id: "detail-21",
    description: "Availability Status",
    source: "Huawei",
    field: "4G",
    type: "PM",
  },
];

interface MetadataFormValues {
  metadataName: string;
  source: string;
  field: string;
  type: string;
}

const INITIAL_METADATA_FORM: MetadataFormValues = {
  metadataName: "",
  source: "",
  field: "",
  type: "",
};

const METADATA_SOURCE_OPTIONS = ["Huawei", "Ericsson", "ZTE", "Nokia", "Samsung"];
const METADATA_TYPE_OPTIONS = ["PM", "CM", "FM", "Syslog"];

function MetadataFormDialog({
  open,
  onOpenChange,
  onSubmit,
  mode,
  initialValues,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: MetadataFormValues) => void;
  mode: "add" | "edit";
  initialValues?: MetadataFormValues;
}) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState<MetadataFormValues>(initialValues ?? INITIAL_METADATA_FORM);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="h-20 shrink-0 gap-1 border-b px-4 py-4 pr-12 text-left">
          <DialogTitle className="text-base leading-6">
            {isEdit ? "Edit Metadata" : "Add New Metadata"}
          </DialogTitle>
          <DialogDescription className="text-sm leading-5">
            {isEdit
              ? "Configure metadata field for your workflow"
              : "Configure a new metadata field for your workflow"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="h-[320px] space-y-4 px-4 py-4">
            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-name">Metadata Name</Label>
              <Input
                id="metadata-name"
                onChange={(event) =>
                  setForm((current) => ({ ...current, metadataName: event.target.value }))
                }
                placeholder="e.g metadata, timezone"
                value={form.metadataName}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-source">Source</Label>
              <Select
                onValueChange={(source) => setForm((current) => ({ ...current, source }))}
                value={form.source}
              >
                <SelectTrigger aria-label="Source" id="metadata-source">
                  <SelectValue placeholder="Select Source" />
                </SelectTrigger>
                <SelectContent className="bg-primary-background">
                  {METADATA_SOURCE_OPTIONS.map((source) => (
                    <SelectItem key={source} value={source}>
                      {source}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-field">Field</Label>
              <Input
                id="metadata-field"
                onChange={(event) =>
                  setForm((current) => ({ ...current, field: event.target.value }))
                }
                placeholder="e.g timezonename"
                value={form.field}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-type">Type</Label>
              <Select
                onValueChange={(type) => setForm((current) => ({ ...current, type }))}
                value={form.type}
              >
                <SelectTrigger aria-label="Type" id="metadata-type">
                  <SelectValue placeholder="Select Type" />
                </SelectTrigger>
                <SelectContent className="bg-primary-background">
                  {METADATA_TYPE_OPTIONS.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="h-[72px] items-center border-t px-4 py-4">
            <Button
              onClick={() => onOpenChange(false)}
              size="sm"
              type="button"
              variant="outline-solid"
            >
              Cancel
            </Button>
            <Button size="sm" type="submit">
              {isEdit ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MetadataSaveConfirmationDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 p-6 sm:max-w-[480px]" showCloseButton={false}>
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="text-xl leading-7">Save Metadata?</DialogTitle>
          <DialogDescription className="text-base leading-6">
            Save these changes in the current local draft. They are not sent to the backend.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="h-10 flex-row justify-end gap-2">
          <Button
            onClick={() => onOpenChange(false)}
            size="default"
            type="button"
            variant="outline-solid"
          >
            Cancel
          </Button>
          <Button onClick={onConfirm} size="default" type="button">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MetadataDeleteConfirmationDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 p-6 sm:max-w-[480px]" showCloseButton={false}>
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="text-xl leading-7">Delete Metadata?</DialogTitle>
          <DialogDescription className="text-base leading-6">
            Remove the selected metadata from the current local draft. Backend data is unchanged.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="h-10 flex-row justify-end gap-2">
          <Button
            onClick={() => onOpenChange(false)}
            size="default"
            type="button"
            variant="outline-solid"
          >
            Cancel
          </Button>
          <Button
            className="bg-general-destructive text-general-destructive-foreground hover:bg-general-destructive/90"
            onClick={onConfirm}
            size="default"
            type="button"
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MetadataDetailTable({
  rows,
  onEdit,
  onDelete,
}: {
  rows: MetadataDetailRow[];
  onEdit: (row: MetadataDetailRow) => void;
  onDelete: (row: MetadataDetailRow) => void;
}) {
  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border">
      <Table className="table-fixed">
        <colgroup>
          <col style={{ width: "calc((100% - 104px) / 4)" }} />
          <col style={{ width: "calc((100% - 104px) / 4)" }} />
          <col style={{ width: "calc((100% - 104px) / 4)" }} />
          <col style={{ width: "calc((100% - 104px) / 4)" }} />
          <col className="w-[104px]" />
        </colgroup>
        <TableHeader>
          <TableRow className="h-12 hover:bg-transparent">
            <TableHead className="h-12 px-4 text-sm font-medium">Description</TableHead>
            <TableHead className="h-12 px-4 text-sm font-medium">Source</TableHead>
            <TableHead className="h-12 px-4 text-sm font-medium">Field</TableHead>
            <TableHead className="h-12 px-4 text-sm font-medium">Type</TableHead>
            <TableHead className="h-12 w-[104px] px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow className="h-[60px] hover:bg-transparent" key={row.id}>
              <TableCell className="h-[60px] px-4 py-2 text-sm">{row.description}</TableCell>
              <TableCell className="h-[60px] px-4 py-2 text-sm">{row.source}</TableCell>
              <TableCell className="h-[60px] px-4 py-2 text-sm">{row.field}</TableCell>
              <TableCell className="h-[60px] px-4 py-2 text-sm">{row.type}</TableCell>
              <TableCell className="h-[60px] w-[104px] px-2 py-2">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    aria-label={`Edit ${row.description}`}
                    className="text-general-primary hover:bg-general-secondary"
                    onClick={() => onEdit(row)}
                    size="icon-xs"
                    title={`Edit ${row.description}`}
                    type="button"
                    variant="ghost"
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    aria-label={`Delete ${row.description}`}
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => onDelete(row)}
                    size="icon-xs"
                    title={`Delete ${row.description}`}
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function MetadataDetailView({
  metadataId,
  onBack,
  groups,
}: {
  metadataId: string;
  onBack: () => void;
  groups?: readonly MetadataGroup[];
}) {
  const selection = findMetadataSelection(metadataId, groups ?? METADATA_GROUPS);
  const [isMetadataFormOpen, setIsMetadataFormOpen] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [pendingSave, setPendingSave] = useState<{
    rowId: string | null;
    values: MetadataFormValues;
  } | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<MetadataDetailRow | null>(null);
  const [detailRows, setDetailRows] = useState<MetadataDetailRow[]>(() =>
    groups ? [...(selection?.row.references ?? [])] : METADATA_DETAIL_ROWS
  );
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<MetadataFilters>(EMPTY_METADATA_FILTERS);
  const [searchQuery, setSearchQuery] = useState("");

  const visibleDetailRows = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    return detailRows.filter((detailRow) => {
      const matchesSearch =
        !query ||
        [detailRow.description, detailRow.source, detailRow.field, detailRow.type].some((value) =>
          value.toLocaleLowerCase().includes(query)
        );
      const matchesSource =
        filters.source.length === 0 || filters.source.includes(detailRow.source);
      const matchesType = filters.type.length === 0 || filters.type.includes(detailRow.type);

      return matchesSearch && matchesSource && matchesType;
    });
  }, [detailRows, filters, searchQuery]);

  const handleNewMetadata = () => {
    setEditingRowId(null);
    setIsMetadataFormOpen(true);
  };

  const handleEditMetadata = (row: MetadataDetailRow) => {
    setEditingRowId(row.id);
    setIsMetadataFormOpen(true);
  };

  const handleDeleteMetadata = (row: MetadataDetailRow) => {
    setPendingDeleteRow(row);
  };

  const handleMetadataFormOpenChange = (open: boolean) => {
    setIsMetadataFormOpen(open);

    if (!open) {
      setEditingRowId(null);
    }
  };

  const handleMetadataFormSubmit = (values: MetadataFormValues) => {
    setIsMetadataFormOpen(false);
    setPendingSave({ rowId: editingRowId, values });
  };

  const handleConfirmSave = () => {
    if (!pendingSave) {
      return;
    }

    setDetailRows((currentRows) => {
      if (pendingSave.rowId) {
        return currentRows.map((row) =>
          row.id === pendingSave.rowId
            ? {
                ...row,
                description: pendingSave.values.metadataName || "New Metadata",
                source: pendingSave.values.source || "-",
                field: pendingSave.values.field || "-",
                type: pendingSave.values.type || "-",
              }
            : row
        );
      }

      return [
        ...currentRows,
        {
          id: `detail-${currentRows.length + 1}`,
          description: pendingSave.values.metadataName || "New Metadata",
          source: pendingSave.values.source || "-",
          field: pendingSave.values.field || "-",
          type: pendingSave.values.type || "-",
        },
      ];
    });
    setPendingSave(null);
    setEditingRowId(null);
  };

  const handleSaveConfirmationOpenChange = (open: boolean) => {
    if (!open) {
      setPendingSave(null);
      setEditingRowId(null);
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteRow) {
      return;
    }

    setDetailRows((currentRows) => currentRows.filter((row) => row.id !== pendingDeleteRow.id));
    setPendingDeleteRow(null);
  };

  const editingRow = editingRowId ? detailRows.find((row) => row.id === editingRowId) : undefined;
  const formInitialValues: MetadataFormValues = editingRow
    ? {
        metadataName: editingRow.description,
        source: editingRow.source,
        field: editingRow.field,
        type: editingRow.type,
      }
    : INITIAL_METADATA_FORM;

  if (!selection) {
    return (
      <section aria-labelledby="metadata-detail-page-title" className="min-h-full">
        <div className="flex items-center gap-2">
          <Button aria-label="Back to metadata" onClick={onBack} size="icon-sm" variant="ghost">
            <ChevronLeft aria-hidden="true" />
          </Button>
          <h1
            className="text-general-foreground text-xl font-semibold"
            id="metadata-detail-page-title"
          >
            Metadata
          </h1>
        </div>
        <div className="text-muted-foreground py-12 text-center text-sm">
          Metadata item not found.
        </div>
      </section>
    );
  }

  const { group, row } = selection;

  return (
    <section
      aria-labelledby="metadata-detail-page-title"
      className="min-h-full"
      data-testid="metadata-detail-page"
      id="metadata-detail-page"
    >
      <div className="grid gap-4 pb-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            aria-label="Back to metadata"
            className="h-9 w-9 shrink-0"
            onClick={onBack}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <h1
            className="text-general-foreground truncate text-xl font-semibold"
            id="metadata-detail-page-title"
          >
            {row.metric}
          </h1>
          <span className="bg-general-secondary text-general-primary inline-flex h-5 shrink-0 items-center rounded-md px-2 text-xs font-semibold">
            {group.name}
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:justify-center">
          <div className="relative w-full max-w-[320px] lg:w-[320px]">
            <Input
              aria-label="Search metadata details"
              className="h-9 pr-9 text-sm shadow-2xs"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by vendor, technology or NE type..."
              value={searchQuery}
            />
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
            />
          </div>
          <Button
            className="h-9 shrink-0"
            onClick={() => setIsFilterOpen(true)}
            variant="outline-solid"
          >
            <ListFilter aria-hidden="true" />
            Filter
          </Button>
        </div>

        <div className="flex justify-start lg:justify-end">
          <Button className="h-10 shrink-0" onClick={handleNewMetadata} variant="outline-solid">
            <Plus aria-hidden="true" />
            Add New Metadata
          </Button>
        </div>
      </div>

      <p className="bg-muted text-muted-foreground mb-4 rounded-md px-3 py-2 text-sm" role="note">
        Local draft: add, edit, and delete changes last only until this page is reloaded.
      </p>

      <MetadataDetailTable
        onDelete={handleDeleteMetadata}
        onEdit={handleEditMetadata}
        rows={visibleDetailRows}
      />
      <MetadataFormDialog
        initialValues={formInitialValues}
        key={isMetadataFormOpen ? `open-${editingRowId ?? "new"}` : "closed"}
        mode={editingRowId ? "edit" : "add"}
        onOpenChange={handleMetadataFormOpenChange}
        onSubmit={handleMetadataFormSubmit}
        open={isMetadataFormOpen}
      />
      <MetadataSaveConfirmationDialog
        onConfirm={handleConfirmSave}
        onOpenChange={handleSaveConfirmationOpenChange}
        open={pendingSave !== null}
      />
      <MetadataDeleteConfirmationDialog
        onConfirm={handleConfirmDelete}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDeleteRow(null);
          }
        }}
        open={pendingDeleteRow !== null}
      />
      <MetadataFilterSheet
        filters={filters}
        onApply={setFilters}
        onOpenChange={setIsFilterOpen}
        open={isFilterOpen}
      />
    </section>
  );
}

export function MetadataDetailPage() {
  const navigate = useNavigate();
  const { metadataId = "" } = useParams({ strict: false }) as { metadataId?: string };
  const clearDynamicBreadcrumb = useDynamicBreadcrumbStore((state) => state.clear);
  const setDynamicBreadcrumb = useDynamicBreadcrumbStore((state) => state.set);
  const metadataQuery = useMetadataCatalog();
  const metadataGroups = metadataQuery.data ?? [];
  const resolvedMetadataLabel = findMetadataSelection(metadataId, metadataGroups)?.row.metric;
  const breadcrumbPath = `/metadata/${encodeURIComponent(metadataId)}`;

  useEffect(() => {
    if (metadataQuery.isLoading) {
      return;
    }

    if (resolvedMetadataLabel) {
      setDynamicBreadcrumb(breadcrumbPath, resolvedMetadataLabel);
    } else {
      clearDynamicBreadcrumb(breadcrumbPath);
    }
  }, [
    breadcrumbPath,
    clearDynamicBreadcrumb,
    metadataId,
    metadataQuery.isLoading,
    resolvedMetadataLabel,
    setDynamicBreadcrumb,
  ]);

  useEffect(
    () => () => {
      clearDynamicBreadcrumb(breadcrumbPath);
    },
    [breadcrumbPath, clearDynamicBreadcrumb]
  );

  if (metadataQuery.isLoading) {
    return (
      <section aria-labelledby="metadata-detail-page-title" className="min-h-full">
        <div className="flex items-center gap-2">
          <Button
            aria-label="Back to metadata"
            onClick={() => void navigate({ to: "/metadata" })}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <h1
            className="text-general-foreground text-xl font-semibold"
            id="metadata-detail-page-title"
          >
            Metadata
          </h1>
        </div>
        <div className="text-muted-foreground py-12 text-center text-sm">Loading metadata...</div>
      </section>
    );
  }

  if (metadataQuery.error) {
    return (
      <section aria-labelledby="metadata-detail-page-title" className="min-h-full">
        <h1 className="text-xl font-semibold" id="metadata-detail-page-title">
          Metadata
        </h1>
        <div
          className="border-destructive/40 bg-destructive/5 mt-4 flex items-center justify-between gap-4 rounded-md border p-4"
          role="alert"
        >
          <p className="text-sm">Metadata detail could not be loaded.</p>
          <Button type="button" variant="outline" onClick={() => void metadataQuery.refetch()}>
            Retry
          </Button>
        </div>
      </section>
    );
  }

  return (
    <MetadataDetailView
      groups={metadataGroups}
      metadataId={metadataId}
      onBack={() => {
        void navigate({ to: "/metadata" });
      }}
    />
  );
}
