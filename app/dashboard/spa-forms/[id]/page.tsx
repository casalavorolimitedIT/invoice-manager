import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerList } from "@/components/spa-forms/answer-list";
import { Reading } from "@/components/spa-forms/reading";
import { SignatureImage } from "@/components/spa-forms/signature";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { formatTimestamp, getFormFields, getHealthFlags, getSubmissionStatus } from "@/lib/spa-forms/answers";
import { getSpaForm } from "@/lib/spa-forms/definitions";
import type { SpaFormSignature } from "@/lib/spa-forms/types";
import { getBusinessUnit } from "@/lib/supabase/business-units";
import { getSpaFormSubmission } from "@/lib/supabase/spa-forms";
import { DeleteFormButton } from "../_components/delete-form-button";
import { SigningPanel } from "../_components/signing-panel";
import { StaffRecordForm } from "../_components/staff-record-form";
import { StatusBadge } from "../_components/status-badge";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Signed({ signature, name, at, note }: { signature: SpaFormSignature; name: string; at: string; note?: string }) {
  return (
    <div className="space-y-2">
      <SignatureImage signature={signature} name={name} />
      <p className="border-t pt-2 text-sm">
        <span className="font-medium">{name}</span>, {formatTimestamp(at)}
      </p>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export default async function SpaFormSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const submission = await getSpaFormSubmission(id);
  const form = submission ? getSpaForm(submission.form_type) : null;
  if (!submission || !form) notFound();

  const businessUnit = await getBusinessUnit(submission.business_unit_id);
  const flagged = getHealthFlags(form, submission.answers);
  const details = getFormFields(form).flatMap((field) => {
    const value = field.kind === "yesno" && field.detailsId ? submission.answers[field.detailsId] : undefined;
    return typeof value === "string" ? [value] : [];
  });

  return (
    <>
      <SiteHeader
        title={form.shortTitle}
        actions={
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/dashboard/spa-forms" />}>
            All forms
          </Button>
        }
      />
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-semibold">{submission.client_name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Reference {submission.reference}. Sent {formatTimestamp(submission.created_at)}
              {businessUnit ? ` to ${businessUnit.name}` : ""}.
            </p>
          </div>
          <StatusBadge status={getSubmissionStatus(submission)} />
        </div>

        {flagged.length > 0 ? (
          <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
            <h2 className="font-semibold text-destructive">Check before treating</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {flagged.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
            {details.map((text) => (
              <p key={text} className="mt-3 text-sm whitespace-pre-wrap">
                <span className="font-medium">Client&apos;s details:</span> {text}
              </p>
            ))}
          </section>
        ) : null}

        {form.version !== submission.form_version ? (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            This client used version {submission.form_version} of the form. The wording below is version {form.version}.
          </p>
        ) : null}

        <div className="grid items-start gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            {form.steps.map((step) =>
              step.fields ? (
                <Panel key={step.id} title={step.title}>
                  <AnswerList fields={step.fields} answers={submission.answers} />
                </Panel>
              ) : null,
            )}
          </div>

          <div className="space-y-6">
            <Panel title="Client's consent">
              {submission.client_signature && submission.client_signed_at ? (
                <>
                  <Signed
                    signature={submission.client_signature}
                    name={submission.client_signed_name ?? submission.client_name}
                    at={submission.client_signed_at}
                    note={submission.client_signature_witness ? "Signed in person on a staff account." : "Signed on the public form."}
                  />
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium">Read what the client agreed to</summary>
                    <div className="mt-4 space-y-6">
                      <Reading sections={form.consent} />
                    </div>
                  </details>
                </>
              ) : (
                <div className="space-y-6">
                  <p className="text-sm text-muted-foreground">
                    Explain the treatment and answer the client&apos;s questions first. Then hand them this screen to read and sign.
                  </p>
                  <div className="space-y-6 text-sm">
                    <Reading sections={form.consent} />
                  </div>
                  <SigningPanel submissionId={submission.id} signer="client" nameLabel="Client's full name" buttonLabel="Save client's signature" />
                </div>
              )}
            </Panel>

            {form.staffFields ? (
              <Panel title="Aesthetician assessment">
                <StaffRecordForm
                  submissionId={submission.id}
                  fields={form.staffFields}
                  record={submission.staff_record}
                  savedAt={submission.staff_record_updated_at}
                />
              </Panel>
            ) : null}

            <Panel title={form.aestheticianDeclaration ? "Aesthetician declaration" : "Aesthetician signature"}>
              {form.aestheticianDeclaration ? <p className="mb-5 text-sm leading-relaxed">{form.aestheticianDeclaration}</p> : null}
              {submission.aesthetician_signature && submission.aesthetician_signed_at ? (
                <Signed
                  signature={submission.aesthetician_signature}
                  name={submission.aesthetician_name ?? "Aesthetician"}
                  at={submission.aesthetician_signed_at}
                />
              ) : submission.client_signed_at ? (
                <SigningPanel submissionId={submission.id} signer="aesthetician" nameLabel="Aesthetician's full name" buttonLabel="Save aesthetician's signature" />
              ) : (
                <p className="text-sm text-muted-foreground">You can sign once the client has signed.</p>
              )}
            </Panel>

            {businessUnit?.current_user_can_manage ? (
              <div className="flex justify-end">
                <DeleteFormButton submissionId={submission.id} clientName={submission.client_name} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
