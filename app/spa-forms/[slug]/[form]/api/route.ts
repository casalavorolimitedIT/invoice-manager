import { NextResponse } from "next/server";
import { z } from "zod";
import { getFormFields, parseAnswers, signatureSchema, signedNameSchema } from "@/lib/spa-forms/answers";
import { getSpaForm } from "@/lib/spa-forms/definitions";
import { createActionClient } from "@/lib/supabase/action";

const submissionSchema = z.object({
  id: z.string().uuid(),
  form_version: z.number().int(),
  answers: z.record(z.string(), z.unknown()),
  signed_name: signedNameSchema.nullable(),
  signature: signatureSchema.nullable(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string; form: string }> }) {
  const { slug, form: formType } = await params;
  const form = getSpaForm(formType);
  if (!form) return NextResponse.json({ error: "This form doesn't exist." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const result = submissionSchema.safeParse({ ...body, id: request.headers.get("X-Submission-Id") });
  if (!result.success) {
    return NextResponse.json({ error: "Your form couldn't be read. Check your name and signature, then try again." }, { status: 400 });
  }

  const { id, form_version, answers: rawAnswers, signed_name, signature } = result.data;

  // The client must have read the wording this version is stored against.
  if (form_version !== form.version) {
    return NextResponse.json({ error: "This form was updated while you had it open. Reload the page and fill it in again." }, { status: 409 });
  }

  if (!form.signAfterConsultation && !signature) {
    return NextResponse.json({ error: "Add your signature before sending." }, { status: 400 });
  }

  const { answers, errors } = parseAnswers(getFormFields(form), rawAnswers);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Some answers are missing or not valid. Go back and check each section.", fieldErrors: errors }, { status: 400 });
  }

  const supabase = await createActionClient();
  const { data: reference, error } = await supabase.rpc("submit_spa_form", {
    p_slug: slug,
    p_id: id,
    p_form_type: form.type,
    p_form_version: form.version,
    p_answers: answers,
    p_signed_name: signed_name,
    p_signature: signature,
  });

  if (error) {
    // Log the code only: Postgres messages can quote the client's medical answers.
    console.error("submit_spa_form failed", error.code);
    return NextResponse.json({ error: "The spa couldn't receive your form. Your answers are still here. Try again, or tell the spa team." }, { status: 502 });
  }

  return NextResponse.json({ reference });
}
