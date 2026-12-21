import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpaFormFlow } from "@/components/spa-forms/spa-form-flow";
import { SpaFormPage } from "@/components/spa-forms/spa-form-page";
import { getSpaForm, SPA_NAME } from "@/lib/spa-forms/definitions";
import { getPublicSpa } from "@/lib/supabase/spa-forms";

type Props = { params: Promise<{ slug: string; form: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const form = getSpaForm((await params).form);
  return form ? { title: form.title } : {};
}

export default async function SpaFormFillPage({ params }: Props) {
  const { slug, form: formType } = await params;
  const form = getSpaForm(formType);
  const spa = form ? await getPublicSpa(slug) : null;
  if (!form || !spa) notFound();

  return (
    <SpaFormPage slug={slug} spaName={SPA_NAME}>
      <SpaFormFlow formType={form.type} slug={slug} spaName={SPA_NAME} />
    </SpaFormPage>
  );
}
