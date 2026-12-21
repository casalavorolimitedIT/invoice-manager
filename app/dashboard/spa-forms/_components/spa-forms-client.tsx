"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SearchInput } from "@/components/custom/search-input";
import { TablePagination } from "@/components/custom/table-pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatTimestamp } from "@/lib/spa-forms/answers";
import { getSpaForm, SPA_FORMS } from "@/lib/spa-forms/definitions";
import type { SpaFormSubmissionSummary } from "@/lib/spa-forms/types";
import { SPA_FORM_STATUS_LABELS, StatusBadge } from "./status-badge";

const PAGE_SIZE = 15;

const formItems = [
  { value: "all", label: "All forms" },
  ...SPA_FORMS.map((form) => ({ value: form.type as string, label: form.shortTitle })),
];

const statusItems = [
  { value: "all", label: "Any status" },
  ...Object.entries(SPA_FORM_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

function Filter({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(next: string | null) => onChange(next ?? "all")} items={items}>
      <SelectTrigger aria-label={label} className="h-11! w-full sm:w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value} label={item.label}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function SpaFormsClient({
  submissions,
  businessUnits,
  initialBusinessUnitFilter,
}: {
  submissions: SpaFormSubmissionSummary[];
  businessUnits: { id: string; name: string }[];
  initialBusinessUnitFilter: string;
}) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [formFilter, setFormFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [businessUnitFilter, setBusinessUnitFilter] = useState(initialBusinessUnitFilter);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return submissions.filter(
      (submission) =>
        (formFilter === "all" || submission.form_type === formFilter) &&
        (statusFilter === "all" || submission.status === statusFilter) &&
        (businessUnitFilter === "all" || submission.business_unit_id === businessUnitFilter) &&
        [submission.client_name, submission.phone_number, submission.reference].join(" ").toLowerCase().includes(query),
    );
  }, [businessUnitFilter, formFilter, search, statusFilter, submissions]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  function filterBy(apply: (value: string) => void) {
    return (value: string) => {
      setPage(0);
      apply(value);
    };
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <div className="min-w-0 flex-1 sm:min-w-64">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, phone or reference"
            isClearable
            delay={250}
            className="h-11! w-full"
          />
        </div>
        <Filter label="Form" value={formFilter} items={formItems} onChange={filterBy(setFormFilter)} />
        <Filter label="Status" value={statusFilter} items={statusItems} onChange={filterBy(setStatusFilter)} />
        {businessUnits.length > 1 ? (
          <Filter
            label="Business unit"
            value={businessUnitFilter}
            items={[{ value: "all", label: "All business units" }, ...businessUnits.map((unit) => ({ value: unit.id, label: unit.name }))]}
            onChange={filterBy(setBusinessUnitFilter)}
          />
        ) : null}
      </div>

      {filtered.length > 0 ? (
        <ul className="divide-y rounded-xl border bg-card">
          {filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map((submission) => (
            <li key={submission.id}>
              <Link
                href={`/dashboard/spa-forms/${submission.id}`}
                className="grid gap-x-6 gap-y-2 px-4 py-4 outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{submission.client_name}</p>
                  <p className="text-sm text-muted-foreground">{submission.phone_number}</p>
                </div>
                <div className="text-sm">
                  <p>{getSpaForm(submission.form_type)?.shortTitle ?? submission.form_type}</p>
                  <p className="text-muted-foreground">
                    {submission.treatment_date ? `Treatment ${formatDate(submission.treatment_date)}` : `Sent ${formatTimestamp(submission.created_at)}`}
                  </p>
                </div>
                <p className={submission.health_flag_count > 0 ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"}>
                  {submission.health_flag_count > 0
                    ? `${submission.health_flag_count} health ${submission.health_flag_count === 1 ? "answer" : "answers"} to check`
                    : "No health answers to check"}
                </p>
                <div className="md:w-40 md:text-right">
                  <StatusBadge status={submission.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <p className="text-sm font-medium">No forms match your search</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different name, form, status or business unit.</p>
        </div>
      )}

      {filtered.length > PAGE_SIZE ? (
        <TablePagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
