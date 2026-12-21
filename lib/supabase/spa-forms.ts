import { getHealthFlags, getSubmissionStatus } from "@/lib/spa-forms/answers";
import { getSpaForm } from "@/lib/spa-forms/definitions";
import type { SpaFormSubmission, SpaFormSubmissionSummary } from "@/lib/spa-forms/types";
import { getPublicGuestFormBusinessUnit } from "@/lib/supabase/business-units";
import { createClient } from "@/lib/supabase/server";

/** The business unit behind a public link, if it is a spa. */
export async function getPublicSpa(slug: string) {
  const businessUnit = await getPublicGuestFormBusinessUnit(slug);
  return businessUnit?.guest_form_spa_default ? businessUnit : null;
}

/** Row-level security limits this to business units the user owns or edits. */
export async function getSpaFormSubmissions(): Promise<SpaFormSubmissionSummary[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("spa_form_submissions")
    .select("id,business_unit_id,reference,form_type,client_name,phone_number,answers,client_signed_at,aesthetician_signed_at,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Loading spa forms failed", error.code);
    return null;
  }

  return (data as SpaFormSubmission[]).map((submission) => {
    const form = getSpaForm(submission.form_type);
    const treatmentDate = submission.answers.treatment_date;
    return {
      id: submission.id,
      business_unit_id: submission.business_unit_id,
      reference: submission.reference,
      form_type: submission.form_type,
      client_name: submission.client_name,
      phone_number: submission.phone_number,
      created_at: submission.created_at,
      status: getSubmissionStatus(submission),
      treatment_date: typeof treatmentDate === "string" ? treatmentDate : null,
      health_flag_count: form ? getHealthFlags(form, submission.answers).length : 0,
    };
  });
}

export async function getSpaFormSubmission(id: string): Promise<SpaFormSubmission | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("spa_form_submissions").select("*").eq("id", id).maybeSingle();
  return (data as SpaFormSubmission | null) ?? null;
}
