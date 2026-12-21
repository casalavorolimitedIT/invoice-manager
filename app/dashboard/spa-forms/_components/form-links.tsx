"use client";

import { Button } from "@/components/ui/button";
import { SPA_FORMS } from "@/lib/spa-forms/definitions";
import { appToast } from "@/lib/toast";

export function FormLinks({ spas }: { spas: { name: string; slug: string }[] }) {
  async function copy(path: string, label: string) {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      appToast.success("Link copied", { description: label });
    } catch {
      appToast.error("Couldn't copy the link", { description: url });
    }
  }

  return spas.map((spa) => (
    <section key={spa.slug} className="rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Client links for {spa.name}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Send one of these to a client, or open it on the spa&apos;s tablet.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => copy(`/spa-forms/${spa.slug}`, "All forms")}>
          Copy link to all forms
        </Button>
        {SPA_FORMS.map((form) => (
          <Button key={form.type} size="sm" variant="outline" onClick={() => copy(`/spa-forms/${spa.slug}/${form.type}`, form.shortTitle)}>
            {form.shortTitle}
          </Button>
        ))}
      </div>
    </section>
  ));
}
