import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  Eye,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import {
  archiveRecords,
  fetchArchiveRecordDetails,
  fetchArchiveRecords,
  permanentlyDeleteArchiveRecords,
  restoreArchiveRecords,
  type ArchiveEntityType,
  type ArchiveRecord,
  type ArchiveRecordDetails,
} from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/archive")({
  head: () => ({
    meta: [
      { title: "Archive — Stickly Client Manager" },
      {
        name: "description",
        content: "Archive, restore, or permanently delete your records.",
      },
    ],
  }),
  component: ArchivePage,
});

const entityTypes: Array<{ value: ArchiveEntityType; label: string }> = [
  { value: "client", label: "Clients" },
  { value: "task", label: "Tasks" },
  { value: "expense", label: "Expenses" },
  { value: "payment", label: "Payments" },
];

function formatDate(date: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function recordKey(record: ArchiveRecord) {
  return `${record.entityType}:${record.id}`;
}

function ArchivePage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedTypes, setSelectedTypes] = useState<ArchiveEntityType[]>([]);
  const [archivedFrom, setArchivedFrom] = useState("");
  const [archivedTo, setArchivedTo] = useState("");
  const [includeActive, setIncludeActive] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [previewRecord, setPreviewRecord] = useState<ArchiveRecord | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const archiveKey = queryKeys.archive({
    entityTypes: selectedTypes,
    archivedFrom,
    archivedTo,
    includeActive,
    search,
    page,
  });
  const archiveQuery = useQuery(
    cachedQueryOptions("archive", {
      queryKey: archiveKey,
      queryFn: () =>
        fetchArchiveRecords({
          entityTypes: selectedTypes.length ? selectedTypes : undefined,
          archivedFrom: archivedFrom || undefined,
          archivedTo: archivedTo || undefined,
          includeActive,
          search: search.trim() || undefined,
          page,
        }),
    }),
  );
  const previewQuery = useQuery(
    cachedQueryOptions("archive", {
      queryKey: [
        "archive",
        "record",
        previewRecord?.entityType,
        previewRecord?.id,
      ],
      queryFn: () =>
        fetchArchiveRecordDetails(previewRecord!.entityType, previewRecord!.id),
      enabled: previewRecord !== null,
    }),
  );
  const records = useMemo(
    () => archiveQuery.data?.records ?? [],
    [archiveQuery.data?.records],
  );
  const total = archiveQuery.data?.total || 0;
  const lastPage = archiveQuery.data?.lastPage || 1;
  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(recordKey(record))),
    [records, selectedKeys],
  );

  useEffect(() => {
    setPage(1);
    setSelectedKeys([]);
  }, [selectedTypes, archivedFrom, archivedTo, includeActive, search]);

  const toggleType = (entityType: ArchiveEntityType) => {
    setSelectedTypes((current) =>
      current.includes(entityType)
        ? current.filter((value) => value !== entityType)
        : [...current, entityType],
    );
  };

  const toggleRecord = (record: ArchiveRecord) => {
    const key = recordKey(record);
    setSelectedKeys((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );
  };

  const runAction = async (
    action: "archive" | "restore" | "delete",
    sourceRecords: ArchiveRecord[],
  ) => {
    if (sourceRecords.length === 0) return;
    setBusy(true);
    const groups = sourceRecords.reduce<
      Partial<Record<ArchiveEntityType, string[]>>
    >((current, record) => {
      current[record.entityType] = [
        ...(current[record.entityType] || []),
        record.id,
      ];
      return current;
    }, {});

    try {
      await Promise.all(
        Object.entries(groups).map(([entityType, ids]) => {
          const type = entityType as ArchiveEntityType;
          if (action === "archive") return archiveRecords(type, ids || []);
          if (action === "restore")
            return restoreArchiveRecords(type, ids || []);
          return permanentlyDeleteArchiveRecords(type, ids || []);
        }),
      );
      setSelectedKeys([]);
      setPreviewRecord((current) =>
        current &&
          sourceRecords.some((record) => recordKey(record) === recordKey(current))
          ? null
          : current,
      );
      await queryClient.invalidateQueries({ queryKey: ["archive"] });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["clients"] }),
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["expenses"] }),
        queryClient.invalidateQueries({ queryKey: ["payments"] }),
        queryClient.invalidateQueries({ queryKey: ["finance"] }),
        queryClient.invalidateQueries({ queryKey: ["statistics"] }),
      ]);
      toast.success(
        action === "archive"
          ? "Records archived."
          : action === "restore"
            ? "Records restored."
            : "Records permanently deleted.",
      );
    } finally {
      setBusy(false);
    }
  };

  const resetFilters = () => {
    setSelectedTypes([]);
    setArchivedFrom("");
    setArchivedTo("");
    setIncludeActive(false);
    setSearch("");
  };
  const hasFilters =
    selectedTypes.length > 0 ||
    archivedFrom ||
    archivedTo ||
    includeActive ||
    search;
  const activeSelected = selectedRecords.filter(
    (record) => record.status === "active",
  );
  const archivedSelected = selectedRecords.filter(
    (record) => record.status === "archived",
  );

  return (
    <PageShell
      title="Archive"
      subtitle="Set records aside, bring them back, or remove them for good."
    >
      <div className="mb-5 flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-full bg-card px-5 py-3 craft-shadow">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search archive"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search records…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">Types</span>

          {entityTypes.map((entityType) => (
            <button
              key={entityType.value}
              type="button"
              aria-pressed={selectedTypes.includes(entityType.value)}
              onClick={() => toggleType(entityType.value)}
              className={cn(
                "rounded-full px-3 py-2 text-xs font-semibold craft-shadow transition-colors",
                selectedTypes.includes(entityType.value)
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent",
              )}
            >
              {entityType.label}
            </button>
          ))}

          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <Switch
              aria-label="Show active records"
              checked={includeActive}
              onCheckedChange={setIncludeActive}
            />
            Show active records
          </label>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters}
            className="ml-auto inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-card hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            Archived from
            <input
              aria-label="Archived from"
              type="date"
              value={archivedFrom}
              onChange={(event) => setArchivedFrom(event.target.value)}
              className="h-9 rounded-full border-0 bg-card px-3 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            Archived to
            <input
              aria-label="Archived to"
              type="date"
              value={archivedTo}
              onChange={(event) => setArchivedTo(event.target.value)}
              className="h-9 rounded-full border-0 bg-card px-3 text-sm craft-shadow outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
      </div>

      {selectedRecords.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-secondary px-4 py-3">
          <span className="mr-2 text-sm font-semibold">
            {selectedRecords.length} selected
          </span>

          <button
            type="button"
            disabled={busy || activeSelected.length === 0}
            onClick={() => void runAction("archive", activeSelected)}
            className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-2 text-xs font-semibold hover:bg-accent disabled:opacity-50"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive selected
          </button>

          <button
            type="button"
            disabled={busy || archivedSelected.length === 0}
            onClick={() => void runAction("restore", archivedSelected)}
            className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-2 text-xs font-semibold hover:bg-accent disabled:opacity-50"
          >
            <ArchiveRestore className="h-3.5 w-3.5" />
            Restore selected
          </button>

          <PermanentDeleteDialog
            disabled={busy}
            count={selectedRecords.length}
            onConfirm={() => void runAction("delete", selectedRecords)}
          />
        </div>
      )}

      <div className="overflow-hidden rounded-3xl bg-card craft-shadow">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-5">
                <span className="sr-only">Select</span>
              </TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Record</TableHead>
              <TableHead>Date archived</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {archiveQuery.isPending && archiveQuery.data === undefined ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  Loading archive…
                </TableCell>
              </TableRow>
            ) : archiveQuery.isError ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  Couldn’t load archive records.
                </TableCell>
              </TableRow>
            ) : records.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  No records match these filters.
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={recordKey(record)}>
                  <TableCell className="pl-5">
                    <input
                      aria-label={`Select ${record.label}`}
                      type="checkbox"
                      checked={selectedKeys.includes(recordKey(record))}
                      onChange={() => toggleRecord(record)}
                    />
                  </TableCell>
                  <TableCell className="capitalize text-muted-foreground">
                    {record.entityType}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {record.label}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(record.archivedAt)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-semibold",
                        record.status === "archived"
                          ? "bg-sage/45"
                          : "bg-secondary",
                      )}
                    >
                      {record.status === "archived" ? "Archived" : "Active"}
                    </span>
                  </TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        aria-label={`View ${record.label}`}
                        onClick={() => setPreviewRecord(record)}
                        className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      {record.status === "archived" ? (
                        <button
                          type="button"
                          aria-label={`Restore ${record.label}`}
                          disabled={busy}
                          onClick={() => void runAction("restore", [record])}
                          className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:bg-sage/45 hover:text-foreground disabled:opacity-50"
                        >
                          <ArchiveRestore className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Archive ${record.label}`}
                          disabled={busy}
                          onClick={() => void runAction("archive", [record])}
                          className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}

                      <PermanentDeleteDialog
                        disabled={busy}
                        count={1}
                        label={record.label}
                        onConfirm={() => void runAction("delete", [record])}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {total > 0 && (
        <Pagination className="mt-6 justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#archive"
                aria-disabled={page <= 1}
                onClick={(event) => {
                  event.preventDefault();
                  if (page > 1) setPage((current) => current - 1);
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink
                href="#archive"
                isActive
                onClick={(event) => event.preventDefault()}
              >
                {page} / {lastPage}
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#archive"
                aria-disabled={page >= lastPage}
                onClick={(event) => {
                  event.preventDefault();
                  if (page < lastPage) setPage((current) => current + 1);
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <RecordPreviewDialog
        record={previewRecord}
        details={previewQuery.data}
        isLoading={previewQuery.isPending}
        isError={previewQuery.isError}
        onOpenChange={(open) => {
          if (!open) setPreviewRecord(null);
        }}
      />
    </PageShell>
  );
}

function RecordPreviewDialog({
  record,
  details,
  isLoading,
  isError,
  onOpenChange,
}: {
  record: ArchiveRecord | null;
  details?: ArchiveRecordDetails;
  isLoading: boolean;
  isError: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      open={record !== null}
      onOpenChange={onOpenChange}
    >
      {record && (
        <DialogContent className="rounded-3xl border-none bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold tracking-wide">
              {record.label}
            </DialogTitle>

            <DialogDescription>Read-only record details.</DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <p className="rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
              Loading record details…
            </p>
          ) : isError || !details ? (
            <p className="rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
              Couldn’t load record details.
            </p>
          ) : (
            <dl className="max-h-[60vh] space-y-3 overflow-y-auto rounded-2xl bg-secondary/60 p-4 text-sm">
              <PreviewRow
                label="Type"
                value={details.entityType}
              />

              <PreviewRow
                label="Archive status"
                value={details.archiveStatus}
              />

              {Object.entries(details.record)
                .filter(
                  ([field, value]) =>
                    !isIdentifierField(field) && !isUuidValue(value),
                )
                .map(([field, value]) => (
                  <PreviewRow
                    key={field}
                    label={formatFieldLabel(field)}
                    value={formatFieldValue(value)}
                  />
                ))}
            </dl>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

function formatFieldLabel(field: string) {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (character) => character.toUpperCase());
}

function formatFieldValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object")
    return JSON.stringify(withoutIdentifiers(value));
  return String(value);
}

function isIdentifierField(field: string) {
  return field === "id" || field.endsWith("Id") || field.endsWith("_id");
}

function isUuidValue(value: unknown) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function withoutIdentifiers(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((entry) => !isUuidValue(entry))
      .map((entry) => withoutIdentifiers(entry));
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([field, entry]) => !isIdentifierField(field) && !isUuidValue(entry),
        )
        .map(([field, entry]) => [field, withoutIdentifiers(entry)]),
    );
  }

  return value;
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>

      <dd className="min-w-0 break-words font-semibold capitalize">{value}</dd>
    </div>
  );
}

function PermanentDeleteDialog({
  disabled,
  count,
  label,
  onConfirm,
}: {
  disabled: boolean;
  count: number;
  label?: string;
  onConfirm: () => void;
}) {
  const subject = label || `${count} selected record${count === 1 ? "" : "s"}`;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={`Permanently delete ${subject}`}
          className="inline-flex h-8 items-center gap-2 rounded-full bg-rose/20 px-3 text-xs font-semibold text-foreground hover:bg-rose/45 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {label ? (
            <span className="sr-only">Permanently delete</span>
          ) : (
            "Delete selected"
          )}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Permanently delete {subject}?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-rose text-rose-foreground hover:bg-rose/90"
            onClick={onConfirm}
          >
            Permanently delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
