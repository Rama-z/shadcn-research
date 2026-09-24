import { useNavigate, useParams } from "@tanstack/react-router";
import { CheckCircle2, ChevronLeft, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/app/auth";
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
import {
  useCreateMetadata,
  useDeleteMetadata,
  useMetadataCatalog,
  useMetadataDetailSearch,
  useMetadataFormOptions,
  useUpdateMetadata,
} from "../../composition";
import { MetadataFailure } from "../../application/errors/metadata.failure";
import { findMetadataSelection } from "../../domain/entities/metadata-catalog";
import type { MetadataGroup, MetadataReference } from "../../domain/entities/metadata-catalog";
import type { CreateMetadataInput } from "../../domain/repositories/metadata.repository";
import { METADATA_GROUPS } from "../metadata.fixtures";

type MetadataDetailRow = MetadataReference;

export interface MetadataActionPermissions {
  readonly create: boolean;
  readonly update: boolean;
  readonly remove: boolean;
}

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

type MetadataFormValues = CreateMetadataInput;

const formatMutationError = (error: unknown, fallbackMessage: string) => {
  const backendMessage = error instanceof MetadataFailure ? error.message.trim() : "";

  return `${backendMessage || fallbackMessage} Please try again.`;
};

const normalizeMetadataType = (value: string | undefined) =>
  (value ?? "")
    .replace(/^PM\s+/i, "")
    .trim()
    .toLocaleLowerCase();

const normalizeMetadataValue = (value: string | null | undefined) => {
  const normalized = value?.trim() ?? "";

  return normalized || "-";
};

const metadataValuesMatch = (left: string | null | undefined, right: string | null | undefined) =>
  normalizeMetadataValue(left).toLocaleLowerCase() ===
  normalizeMetadataValue(right).toLocaleLowerCase();

const toMetadataSlug = (value: string) =>
  value
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "metadata";

const getMetadataDestinationLabel = (values: MetadataFormValues) => {
  const type = normalizeMetadataType(values.type).toLocaleUpperCase() || "-";
  const vendor = normalizeMetadataValue(values.vendor);
  const location =
    normalizeMetadataType(values.type) === "core"
      ? normalizeMetadataValue(values.neName)
      : normalizeMetadataValue(values.technology);

  return [type, vendor, location].join(" ");
};

const getMetadataDestinationId = (
  values: MetadataFormValues,
  metadataId: string,
  selection: ReturnType<typeof findMetadataSelection>,
  groups: readonly MetadataGroup[]
) => {
  const type = normalizeMetadataType(values.type) || normalizeMetadataType(selection?.group.name);
  const group = groups.find((candidate) => normalizeMetadataType(candidate.name) === type);
  const selectedGroup =
    normalizeMetadataType(selection?.group.name) === type ? selection?.group : undefined;
  const location = type === "core" ? values.neName : values.technology;
  const vendor = normalizeMetadataValue(values.vendor);
  const groupingValue = normalizeMetadataValue(location);
  const matchingRow = (group ?? selectedGroup)?.rows.find((candidate) => {
    const candidateLocation = type === "core" ? candidate.neType : candidate.technology;

    return (
      metadataValuesMatch(candidate.vendor, values.vendor) &&
      metadataValuesMatch(candidateLocation, groupingValue)
    );
  });

  if (matchingRow) {
    return matchingRow.id;
  }

  const rowKey = `${vendor}_${groupingValue}`;
  const destinationGroupId = group?.id ?? selectedGroup?.id ?? toMetadataSlug(type || "metadata");

  return `${destinationGroupId}--${toMetadataSlug(rowKey)}`;
};

const getMetadataToastAction = (
  destinationId: string,
  currentMetadataId: string,
  onViewMetadata?: (metadataId: string) => void
) => {
  if (!onViewMetadata || !destinationId || destinationId === currentMetadataId) {
    return undefined;
  }

  return {
    label: "View Metadata",
    onClick: () => onViewMetadata(destinationId),
  };
};

const INITIAL_METADATA_FORM: MetadataFormValues = {
  technology: "",
  type: "",
  vendor: "",
  outputField: "",
  sourceType: "",
  sourceField: "",
  neName: "",
  remarks: "",
};

function MetadataFormDialog({
  open,
  onOpenChange,
  onSubmit,
  mode,
  initialValues,
  technologyOptions,
  typeOptions,
  areOptionsLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: MetadataFormValues) => void;
  mode: "add" | "edit";
  initialValues?: MetadataFormValues;
  technologyOptions: readonly string[];
  typeOptions: readonly string[];
  areOptionsLoading: boolean;
}) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState<MetadataFormValues>(initialValues ?? INITIAL_METADATA_FORM);
  const availableTechnologies = Array.from(
    new Set([form.technology, ...technologyOptions].filter(Boolean))
  );
  const availableTypes = Array.from(new Set([form.type, ...typeOptions].filter(Boolean)));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ ...form, remarks: "" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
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
          <div className="max-h-[65vh] space-y-4 overflow-y-auto px-4 py-4">
            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-technology">Technology</Label>
              <Select
                onValueChange={(technology) => setForm((current) => ({ ...current, technology }))}
                value={form.technology}
              >
                <SelectTrigger aria-label="Technology" id="metadata-technology">
                  <SelectValue
                    placeholder={areOptionsLoading ? "Loading Technology..." : "Select Technology"}
                  />
                </SelectTrigger>
                <SelectContent className="bg-primary-background">
                  {availableTechnologies.map((technology) => (
                    <SelectItem key={technology} value={technology}>
                      {technology}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-type">Type</Label>
              <Select
                onValueChange={(type) => setForm((current) => ({ ...current, type }))}
                value={form.type}
              >
                <SelectTrigger aria-label="Type" id="metadata-type">
                  <SelectValue
                    placeholder={areOptionsLoading ? "Loading Type..." : "Select Type"}
                  />
                </SelectTrigger>
                <SelectContent className="bg-primary-background">
                  {availableTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-vendor">Vendor</Label>
              <Input
                id="metadata-vendor"
                onChange={(event) =>
                  setForm((current) => ({ ...current, vendor: event.target.value }))
                }
                placeholder="e.g Ericsson"
                value={form.vendor}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-output-field">Metadata</Label>
              <Input
                id="metadata-output-field"
                onChange={(event) =>
                  setForm((current) => ({ ...current, outputField: event.target.value }))
                }
                placeholder="e.g cell_id"
                value={form.outputField}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-source-type">Source</Label>
              <Input
                id="metadata-source-type"
                onChange={(event) =>
                  setForm((current) => ({ ...current, sourceType: event.target.value }))
                }
                placeholder="e.g XML"
                value={form.sourceType}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-source-field">Field</Label>
              <Input
                id="metadata-source-field"
                onChange={(event) =>
                  setForm((current) => ({ ...current, sourceField: event.target.value }))
                }
                placeholder="e.g cellId"
                value={form.sourceField}
              />
            </div>

            <div className="grid h-[60px] gap-1">
              <Label htmlFor="metadata-ne-name">NE Name</Label>
              <Input
                id="metadata-ne-name"
                onChange={(event) =>
                  setForm((current) => ({ ...current, neName: event.target.value }))
                }
                placeholder="e.g eNodeB"
                value={form.neName}
              />
            </div>
          </div>

          <DialogFooter className="h-[72px] items-center border-t px-4 py-4">
            <Button
              className="cursor-pointer"
              onClick={() => onOpenChange(false)}
              size="sm"
              type="button"
              variant="outline-solid"
            >
              Cancel
            </Button>
            <Button className="cursor-pointer" size="sm" type="submit">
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
  isPending,
  errorMessage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
  errorMessage?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 rounded-xl p-8 shadow-xl sm:max-w-[480px]"
        showCloseButton={false}
      >
        <DialogHeader className="gap-4 text-left">
          <DialogTitle className="text-2xl leading-8">Save Metadata?</DialogTitle>
          <DialogDescription className="text-base leading-6">
            Save your changes to make this metadata available for use
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <p className="text-destructive text-sm" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <DialogFooter className="flex-row justify-end gap-2 pt-1">
          <Button
            className="h-10 min-w-24 cursor-pointer"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            size="default"
            type="button"
            variant="outline-solid"
          >
            Cancel
          </Button>
          <Button
            className="h-10 min-w-24 cursor-pointer"
            disabled={isPending}
            onClick={onConfirm}
            size="default"
            type="button"
          >
            {isPending ? "Saving..." : "Save"}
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
  isPending,
  errorMessage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
  errorMessage?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-6 rounded-xl p-8 shadow-xl sm:max-w-[480px]"
        showCloseButton={false}
      >
        <DialogHeader className="gap-4 text-left">
          <DialogTitle className="text-2xl leading-8">Delete Metadata?</DialogTitle>
          <DialogDescription className="text-base leading-6">
            This action cannot be undone. The selected metadata will be permanently removed.
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <p className="text-destructive text-sm" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <DialogFooter className="flex-row justify-end gap-2 pt-1">
          <Button
            className="h-10 min-w-24 cursor-pointer"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            size="default"
            type="button"
            variant="outline-solid"
          >
            Cancel
          </Button>
          <Button
            className="bg-general-destructive text-general-destructive-foreground hover:bg-general-destructive/90 h-10 min-w-24 cursor-pointer"
            disabled={isPending}
            onClick={onConfirm}
            size="default"
            type="button"
          >
            {isPending ? "Deleting..." : "Delete"}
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
  permissions,
}: {
  rows: MetadataDetailRow[];
  onEdit: (row: MetadataDetailRow) => void;
  onDelete: (row: MetadataDetailRow) => void;
  permissions: MetadataActionPermissions;
}) {
  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border">
      <Table className="table-fixed">
        <colgroup>
          <col style={{ width: "calc((100% - 104px) / 3)" }} />
          <col style={{ width: "calc((100% - 104px) / 3)" }} />
          <col style={{ width: "calc((100% - 104px) / 3)" }} />
          <col className="w-[104px]" />
        </colgroup>
        <TableHeader>
          <TableRow className="h-12 hover:bg-transparent">
            <TableHead className="h-12 px-4 text-sm font-medium">Metadata</TableHead>
            <TableHead className="h-12 px-4 text-sm font-medium">Source</TableHead>
            <TableHead className="h-12 px-4 text-sm font-medium">Field</TableHead>
            <TableHead className="h-12 w-[104px] px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell className="text-muted-foreground h-24 text-center text-sm" colSpan={4}>
                No metadata found.
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((row) => (
            <TableRow className="h-[60px] hover:bg-transparent" key={row.id}>
              <TableCell className="h-[60px] min-w-0 overflow-hidden px-4 py-2 text-sm">
                <span className="block truncate" title={row.description}>
                  {row.description}
                </span>
              </TableCell>
              <TableCell className="h-[60px] min-w-0 overflow-hidden px-4 py-2 text-sm">
                <span className="block truncate" title={row.source}>
                  {row.source}
                </span>
              </TableCell>
              <TableCell className="h-[60px] min-w-0 overflow-hidden px-4 py-2 text-sm">
                <span className="block truncate" title={row.field}>
                  {row.field}
                </span>
              </TableCell>
              <TableCell className="h-[60px] w-[104px] px-2 py-2">
                <div className="flex items-center justify-end gap-1">
                  {permissions.update ? (
                    <Button
                      aria-label={`Edit ${row.description}`}
                      className="text-general-primary hover:bg-general-secondary cursor-pointer"
                      onClick={() => onEdit(row)}
                      size="icon-xs"
                      title={`Edit ${row.description}`}
                      type="button"
                      variant="ghost"
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                  ) : null}
                  {permissions.remove ? (
                    <Button
                      aria-label={`Delete ${row.description}`}
                      className="text-destructive hover:bg-destructive/10 cursor-pointer"
                      onClick={() => onDelete(row)}
                      size="icon-xs"
                      title={`Delete ${row.description}`}
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  ) : null}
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
  technologyOptions = [],
  typeOptions = [],
  areFormOptionsLoading = false,
  onCreateMetadata,
  onUpdateMetadata,
  onDeleteMetadata,
  onViewMetadata,
  searchValue,
  onSearchChange,
  searchedRows,
  isSearchLoading = false,
  isSearchError = false,
  onRetrySearch,
  permissions,
}: {
  metadataId: string;
  onBack: () => void;
  groups?: readonly MetadataGroup[];
  technologyOptions?: readonly string[];
  typeOptions?: readonly string[];
  areFormOptionsLoading?: boolean;
  onCreateMetadata?: (input: CreateMetadataInput) => Promise<void>;
  onUpdateMetadata?: (id: string, input: CreateMetadataInput) => Promise<void>;
  onDeleteMetadata?: (id: string) => Promise<void>;
  onViewMetadata?: (metadataId: string) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchedRows?: readonly MetadataDetailRow[];
  isSearchLoading?: boolean;
  isSearchError?: boolean;
  onRetrySearch?: () => void;
  permissions: MetadataActionPermissions;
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
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const searchQuery = searchValue ?? localSearchQuery;
  const setSearchQuery = onSearchChange ?? setLocalSearchQuery;
  const [isSavePending, setIsSavePending] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [isDeletePending, setIsDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  const visibleDetailRows = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    return (searchedRows ?? detailRows).filter((detailRow) => {
      const matchesSearch =
        searchedRows !== undefined ||
        !query ||
        [detailRow.description, detailRow.source, detailRow.field, detailRow.type].some((value) =>
          value?.toLocaleLowerCase().includes(query)
        );
      return matchesSearch;
    });
  }, [detailRows, searchQuery, searchedRows]);

  const handleNewMetadata = () => {
    setEditingRowId(null);
    setIsMetadataFormOpen(true);
  };

  const handleEditMetadata = (row: MetadataDetailRow) => {
    setEditingRowId(row.id);
    setIsMetadataFormOpen(true);
  };

  const handleDeleteMetadata = (row: MetadataDetailRow) => {
    setDeleteError(undefined);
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
    setSaveError(undefined);
    setPendingSave({ rowId: editingRowId, values });
  };

  const applyPendingSave = (save: NonNullable<typeof pendingSave>) => {
    setDetailRows((currentRows) => {
      if (save.rowId) {
        return currentRows.map((row) =>
          row.id === save.rowId
            ? {
                ...row,
                description: save.values.outputField || "New Metadata",
                source: save.values.sourceType || "-",
                field: save.values.sourceField || "-",
                type: save.values.type || "-",
                neName: save.values.neName || null,
                remarks: null,
              }
            : row
        );
      }

      return [
        ...currentRows,
        {
          id: `detail-${currentRows.length + 1}`,
          description: save.values.outputField || "New Metadata",
          source: save.values.sourceType || "-",
          field: save.values.sourceField || "-",
          type: save.values.type || "-",
          neName: save.values.neName || null,
          remarks: null,
        },
      ];
    });
    setPendingSave(null);
    setEditingRowId(null);
  };

  const handleConfirmSave = async () => {
    if (!pendingSave) {
      return;
    }

    const save = pendingSave;
    const rowId = save.rowId;
    const persistSave = rowId
      ? onUpdateMetadata
        ? () => onUpdateMetadata(rowId, save.values)
        : undefined
      : onCreateMetadata
        ? () => onCreateMetadata(save.values)
        : undefined;

    if (persistSave) {
      setIsSavePending(true);
      setSaveError(undefined);

      try {
        await persistSave();
      } catch (error) {
        setSaveError(
          formatMutationError(
            error,
            save.rowId ? "Metadata could not be updated." : "Metadata could not be created."
          )
        );
        setIsSavePending(false);
        return;
      }

      setIsSavePending(false);
      const item = save.values.outputField.trim() || "Metadata";
      const destination = getMetadataDestinationLabel(save.values);
      const destinationId = getMetadataDestinationId(
        save.values,
        metadataId,
        selection,
        groups ?? METADATA_GROUPS
      );
      const action = getMetadataToastAction(destinationId, metadataId, onViewMetadata);
      const isEdit = Boolean(rowId);

      toast.success(`${item} ${isEdit ? "updated" : "added"} successfully`, {
        className: "metadata-success-toast",
        description: `${item} was ${isEdit ? "updated in" : "added to"} ${destination}`,
        duration: 5_000,
        icon: <CheckCircle2 aria-hidden="true" className="metadata-toast-check" />,
        position: "top-center",
        ...(action ? { action } : {}),
      });
    }

    applyPendingSave(save);
  };

  const handleSaveConfirmationOpenChange = (open: boolean) => {
    if (!open && !isSavePending) {
      setPendingSave(null);
      setEditingRowId(null);
      setSaveError(undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow) {
      return;
    }

    const row = pendingDeleteRow;
    if (onDeleteMetadata) {
      setIsDeletePending(true);
      setDeleteError(undefined);

      try {
        await onDeleteMetadata(row.id);
      } catch (error) {
        setDeleteError(formatMutationError(error, "Metadata could not be deleted."));
        setIsDeletePending(false);
        return;
      }

      setIsDeletePending(false);
      const type = selection?.group.name.replace(/^PM\s+/i, "") ?? "-";
      const destination = getMetadataDestinationLabel({
        technology: selection?.row.technology ?? "",
        type,
        vendor: selection?.row.vendor ?? "",
        outputField: row.description,
        sourceType: row.source,
        sourceField: row.field,
        neName: selection?.row.neType ?? row.neName ?? "",
        remarks: "",
      });

      toast.success(`${row.description} deleted successfully`, {
        className: "metadata-success-toast",
        description: `${row.description} was deleted from ${destination}`,
        duration: 5_000,
        icon: <CheckCircle2 aria-hidden="true" className="metadata-toast-check" />,
        position: "top-center",
      });
    }

    setDetailRows((currentRows) => currentRows.filter((candidate) => candidate.id !== row.id));
    setPendingDeleteRow(null);
  };

  const editingRow = editingRowId
    ? (searchedRows ?? detailRows).find((row) => row.id === editingRowId)
    : undefined;
  const formInitialValues: MetadataFormValues = editingRow
    ? {
        technology: selection?.row.technology ?? "",
        type: editingRow.type,
        vendor: selection?.row.vendor ?? "",
        outputField: editingRow.description,
        sourceType: editingRow.source,
        sourceField: editingRow.field,
        neName: editingRow.neName ?? "",
        remarks: "",
      }
    : {
        ...INITIAL_METADATA_FORM,
        technology: selection?.row.technology ?? "",
        type: selection?.group.name.replace(/^PM\s+/i, "") ?? "",
        vendor: selection?.row.vendor ?? "",
      };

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
            {group.name} {row.metric}
          </h1>
          <span className="bg-general-secondary text-general-primary inline-flex h-5 shrink-0 items-center rounded-md px-2 text-xs font-semibold">
            {detailRows.length} Metadata
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:justify-center">
          <div className="relative w-full max-w-[320px] lg:w-[320px]">
            <Input
              aria-label="Search metadata details"
              className="h-9 pr-9 text-sm shadow-2xs"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search metadata fields..."
              value={searchQuery}
            />
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
            />
          </div>
        </div>

        <div className="flex justify-start lg:justify-end">
          {permissions.create ? (
            <Button
              className="h-10 shrink-0 cursor-pointer"
              onClick={handleNewMetadata}
              variant="outline-solid"
            >
              <Plus aria-hidden="true" />
              Add New Metadata
            </Button>
          ) : null}
        </div>
      </div>

      {isSearchError ? (
        <div
          className="border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4 rounded-md border p-4"
          role="alert"
        >
          <p className="text-sm">Metadata search could not be loaded.</p>
          {onRetrySearch ? (
            <Button onClick={onRetrySearch} type="button" variant="outline">
              Retry
            </Button>
          ) : null}
        </div>
      ) : isSearchLoading ? (
        <div className="text-muted-foreground py-12 text-center text-sm" role="status">
          Searching metadata...
        </div>
      ) : (
        <MetadataDetailTable
          onDelete={handleDeleteMetadata}
          onEdit={handleEditMetadata}
          permissions={permissions}
          rows={visibleDetailRows}
        />
      )}
      <MetadataFormDialog
        areOptionsLoading={areFormOptionsLoading}
        initialValues={formInitialValues}
        key={isMetadataFormOpen ? `open-${editingRowId ?? "new"}` : "closed"}
        mode={editingRowId ? "edit" : "add"}
        onOpenChange={handleMetadataFormOpenChange}
        onSubmit={handleMetadataFormSubmit}
        open={isMetadataFormOpen}
        technologyOptions={technologyOptions}
        typeOptions={typeOptions}
      />
      <MetadataSaveConfirmationDialog
        errorMessage={saveError}
        isPending={isSavePending}
        onConfirm={handleConfirmSave}
        onOpenChange={handleSaveConfirmationOpenChange}
        open={pendingSave !== null}
      />
      <MetadataDeleteConfirmationDialog
        errorMessage={deleteError}
        isPending={isDeletePending}
        onConfirm={handleConfirmDelete}
        onOpenChange={(open) => {
          if (!open && !isDeletePending) {
            setPendingDeleteRow(null);
            setDeleteError(undefined);
          }
        }}
        open={pendingDeleteRow !== null}
      />
    </section>
  );
}

export function MetadataDetailPage() {
  const { hasFeature } = useAuth();
  const navigate = useNavigate();
  const { metadataId = "" } = useParams({ strict: false }) as { metadataId?: string };
  const clearDynamicBreadcrumb = useDynamicBreadcrumbStore((state) => state.clear);
  const setDynamicBreadcrumb = useDynamicBreadcrumbStore((state) => state.set);
  const metadataQuery = useMetadataCatalog();
  const [searchQuery, setSearchQuery] = useState("");
  const selectedMetadata = findMetadataSelection(metadataId, metadataQuery.data ?? []);
  const selectedType = selectedMetadata?.group.name.replace(/^PM\s+/i, "") ?? "";
  const selectedVendor = selectedMetadata?.row.vendor ?? "";
  const detailSearchQuery = useMetadataDetailSearch(searchQuery, selectedType, selectedVendor);
  const formOptionsQuery = useMetadataFormOptions();
  const createMetadataMutation = useCreateMetadata();
  const updateMetadataMutation = useUpdateMetadata();
  const deleteMetadataMutation = useDeleteMetadata();
  const metadataGroups = metadataQuery.data ?? [];
  const isSearching = searchQuery.trim().length > 0;
  const searchedRows = isSearching
    ? (findMetadataSelection(metadataId, detailSearchQuery.data ?? [])?.row.references ?? [])
    : undefined;
  const resolvedMetadataLabel = findMetadataSelection(metadataId, metadataGroups)?.row.metric;
  const breadcrumbPath = `/metadata/${encodeURIComponent(metadataId)}`;
  const permissions: MetadataActionPermissions = {
    create: hasFeature("CREATE_METADATA"),
    update: hasFeature("UPDATE_METADATA"),
    remove: hasFeature("DELETE_METADATA"),
  };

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
      areFormOptionsLoading={formOptionsQuery.isLoading}
      groups={metadataGroups}
      key={`${metadataId}-${metadataQuery.dataUpdatedAt}`}
      metadataId={metadataId}
      permissions={permissions}
      onBack={() => {
        void navigate({ to: "/metadata" });
      }}
      onCreateMetadata={(input) => createMetadataMutation.mutateAsync(input)}
      onDeleteMetadata={(id) => deleteMetadataMutation.mutateAsync(id)}
      onUpdateMetadata={(id, values) => updateMetadataMutation.mutateAsync({ id, values })}
      onViewMetadata={(destinationId) => {
        void navigate({
          to: "/metadata/$metadataId",
          params: { metadataId: destinationId },
        });
      }}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchedRows={searchedRows}
      isSearchLoading={
        isSearching && (detailSearchQuery.isDebouncing || detailSearchQuery.isPending)
      }
      isSearchError={isSearching && !detailSearchQuery.isDebouncing && detailSearchQuery.isError}
      onRetrySearch={() => void detailSearchQuery.refetch()}
      technologyOptions={formOptionsQuery.data?.technologies}
      typeOptions={formOptionsQuery.data?.types}
    />
  );
}
