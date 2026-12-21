"use client";

import { useState } from "react";
import { FormFields } from "@/components/spa-forms/form-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { todayIso } from "@/lib/spa-forms/answers";
import type { SpaFormField, SpaStaffRecord, SpaTreatmentRecordRow } from "@/lib/spa-forms/types";
import { appToast } from "@/lib/toast";

const columns: { id: keyof SpaTreatmentRecordRow; label: string; type: "date" | "text" }[] = [
  { id: "date", label: "Date", type: "date" },
  { id: "treatment", label: "Treatment", type: "text" },
  { id: "products", label: "Products used", type: "text" },
  { id: "therapist", label: "Therapist", type: "text" },
  { id: "response", label: "Client response", type: "text" },
];

export function StaffRecordForm({
  submissionId,
  fields,
  record,
  savedAt,
}: {
  submissionId: string;
  fields: SpaFormField[];
  record: SpaStaffRecord;
  savedAt: string;
}) {
  const [assessment, setAssessment] = useState(record.assessment ?? {});
  const [treatments, setTreatments] = useState(record.treatments ?? []);
  // Which saved copy these edits started from. The server refuses to overwrite a newer one.
  const [basedOn, setBasedOn] = useState(savedAt);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const response = await fetch(`/dashboard/spa-forms/${submissionId}/api`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessment, treatments, based_on: basedOn }),
      });
      const result = (await response.json().catch(() => null)) as {
        saved_at?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;
      setErrors(result?.fieldErrors ?? {});
      if (!response.ok || !result?.saved_at) {
        appToast.error("Assessment not saved", { description: result?.error ?? "Try again." });
        return;
      }
      setBasedOn(result.saved_at);
      appToast.success("Assessment saved");
    } catch {
      appToast.error("Assessment not saved", { description: "Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  }

  function changeRow(index: number, id: keyof SpaTreatmentRecordRow, value: string) {
    setTreatments((rows) => rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [id]: value } : row)));
  }

  return (
    <div className="space-y-8">
      <FormFields
        fields={fields}
        answers={assessment}
        errors={errors}
        onChange={(id, value) => setAssessment((current) => ({ ...current, [id]: value }))}
      />

      <section className="space-y-4">
        <h3 className="font-semibold">Treatment record</h3>
        {treatments.map((row, index) => (
          <fieldset key={index} className="space-y-3 rounded-lg border p-4">
            <legend className="px-1 text-sm font-medium">Treatment {index + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {columns.map((column) => (
                <div key={column.id} className="space-y-1.5">
                  <Label htmlFor={`treatment-${index}-${column.id}`}>{column.label}</Label>
                  <Input
                    id={`treatment-${index}-${column.id}`}
                    type={column.type}
                    maxLength={300}
                    value={row[column.id]}
                    onChange={(event) => changeRow(index, column.id, event.target.value)}
                  />
                </div>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setTreatments((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}>
              Remove treatment {index + 1}
            </Button>
          </fieldset>
        ))}
        <Button
          variant="outline"
          onClick={() =>
            setTreatments((rows) => [...rows, { date: todayIso(), treatment: "", products: "", therapist: "", response: "" }])
          }
        >
          Add treatment
        </Button>
      </section>

      <Button className="h-11 px-6" disabled={saving} onClick={save}>
        {saving ? "Saving…" : "Save assessment"}
      </Button>
    </div>
  );
}
