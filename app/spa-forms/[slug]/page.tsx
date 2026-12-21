import Link from "next/link";
import { notFound } from "next/navigation";
import { DataUse } from "@/components/spa-forms/data-use";
import { SpaFormPage } from "@/components/spa-forms/spa-form-page";
import { SPA_FORMS } from "@/lib/spa-forms/definitions";
import { getPublicSpa } from "@/lib/supabase/spa-forms";

export default async function SpaFormsIndexPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const spa = await getPublicSpa(slug);
  if (!spa) notFound();

  return (
    <SpaFormPage slug={slug} spaName={spa.name}>
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div>
          <h1 className="text-4xl leading-tight text-primary sm:text-5xl">Which form do you need?</h1>
          <p className="mt-4 max-w-prose leading-relaxed text-muted-foreground">
            Not sure? Ask your aesthetician, or start with the facial consultation.
          </p>
          <ul className="mt-8 divide-y border-y">
            {SPA_FORMS.map((form) => (
              <li key={form.type}>
                <Link
                  href={`/spa-forms/${slug}/${form.type}`}
                  className="block px-1 py-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="block text-xl font-bold text-primary">{form.shortTitle}</span>
                  <span className="mt-1 block text-muted-foreground">{form.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <section aria-labelledby="data-use-heading">
          <h2 id="data-use-heading" className="mb-6 text-2xl text-primary">
            Where your answers go
          </h2>
          <DataUse spaName={spa.name} />
        </section>
      </div>
    </SpaFormPage>
  );
}
