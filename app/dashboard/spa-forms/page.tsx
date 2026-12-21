import { SiteHeader } from "@/components/site-header";
import { getBusinessUnitScope } from "@/lib/business-unit-scope";
import { getSpaFormSubmissions } from "@/lib/supabase/spa-forms";
import { FormLinks } from "./_components/form-links";
import { SpaFormsClient } from "./_components/spa-forms-client";

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-dashed p-12 text-center">
      <h2 className="font-semibold">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export default async function SpaFormsPage() {
  const [{ businessUnits, activeBusinessUnitId }, submissions] = await Promise.all([
    getBusinessUnitScope(),
    getSpaFormSubmissions(),
  ]);

  const editable = businessUnits.filter((unit) => unit.current_user_can_edit);
  const spas = editable.flatMap((unit) =>
    unit.guest_form_spa_default && unit.public_guest_form_slug ? [{ name: unit.name, slug: unit.public_guest_form_slug }] : [],
  );
  const unitsWithForms = editable
    .filter((unit) => unit.guest_form_spa_default || submissions?.some((submission) => submission.business_unit_id === unit.id))
    .map(({ id, name }) => ({ id, name }));

  return (
    <>
      <SiteHeader title="Spa Forms" />
      <div className="space-y-6 p-4 md:p-6">
        <FormLinks spas={spas} />
        {submissions === null ? (
          <Message title="Forms couldn't be loaded" text="Reload the page. If this continues, the spa forms database update may not have been applied yet." />
        ) : submissions.length > 0 ? (
          <SpaFormsClient
            submissions={submissions}
            businessUnits={unitsWithForms}
            initialBusinessUnitFilter={unitsWithForms.some((unit) => unit.id === activeBusinessUnitId) ? activeBusinessUnitId! : "all"}
          />
        ) : spas.length > 0 ? (
          <Message title="No forms yet" text="Forms appear here as soon as a client sends one." />
        ) : (
          <Message
            title="No spa forms to show"
            text="You need owner or editor access to a business unit that has the spa guest form switched on and a public form link."
          />
        )}
      </div>
    </>
  );
}
