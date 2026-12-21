import { NextResponse } from "next/server";
import { z } from "zod";
import { parseAnswers, signatureSchema, signedNameSchema } from "@/lib/spa-forms/answers";
import { getSpaForm } from "@/lib/spa-forms/definitions";
import { createActionClient } from "@/lib/supabase/action";
import { getSpaFormSubmission } from "@/lib/supabase/spa-forms";

type Context = { params: Promise<{ id: string }> };

const signSchema = z.object({
  signer: z.enum(["client", "aesthetician"]),
  name: signedNameSchema,
  signature: signatureSchema,
});

const cell = z.string().trim().max(300);
const staffRecordSchema = z.object({
  assessment: z.record(z.string(), z.unknown()),
  treatments: z
    .array(z.object({ date: cell, treatment: cell, products: cell, therapist: cell, response: cell }))
    .max(100),
  based_on: z.string().min(1),
});

const fail = (error: string, status: number, extra?: object) => NextResponse.json({ error, ...extra }, { status });

// Access is enforced by the database: row-level security for PUT and DELETE,
// and a permission check inside sign_spa_form for POST.

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const result = signSchema.safeParse(await request.json().catch(() => null));
  if (!result.success) return fail("Add a full name and a signature.", 400);

  const supabase = await createActionClient();
  const { error } = await supabase.rpc("sign_spa_form", {
    p_id: id,
    p_signer: result.data.signer,
    p_signed_name: result.data.name,
    p_signature: result.data.signature,
  });

  // P0001 is an exception raised by the function itself, written to be shown.
  if (error) return fail(error.code === "P0001" ? `${error.message}.` : "Try again.", 400);
  return NextResponse.json({ ok: true });
}

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const result = staffRecordSchema.safeParse(await request.json().catch(() => null));
  if (!result.success) return fail("Keep each treatment entry under 300 characters.", 400);

  const submission = await getSpaFormSubmission(id);
  const form = submission ? getSpaForm(submission.form_type) : null;
  if (!form?.staffFields) return fail("Form not found.", 404);

  const { answers: assessment, errors } = parseAnswers(form.staffFields, result.data.assessment);
  if (Object.keys(errors).length > 0) return fail("Check the highlighted answers.", 400, { fieldErrors: errors });

  const treatments = result.data.treatments.filter(({ treatment, products, therapist, response }) =>
    Boolean(treatment || products || therapist || response),
  );

  const supabase = await createActionClient();
  const { data, error } = await supabase
    .from("spa_form_submissions")
    .update({ staff_record: { assessment, treatments }, staff_record_updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("staff_record_updated_at", result.data.based_on)
    .select("staff_record_updated_at")
    .maybeSingle();

  if (error) return fail("Try again.", 400);
  if (!data) return fail("Someone else saved changes since you opened this form. Copy your notes, then reload the page.", 409);
  return NextResponse.json({ saved_at: data.staff_record_updated_at });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createActionClient();
  const { data, error } = await supabase.from("spa_form_submissions").delete().eq("id", id).select("id").maybeSingle();

  if (error || !data) return fail("Only an owner can delete this form.", 403);
  return NextResponse.json({ ok: true });
}
