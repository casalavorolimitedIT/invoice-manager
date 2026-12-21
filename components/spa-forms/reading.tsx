import type { SpaFormReading } from "@/lib/spa-forms/types";

export function Reading({ sections }: { sections: SpaFormReading[] }) {
  return sections.map((section) => (
    <section key={section.title} className="space-y-4">
      <h3 className="bg-muted px-4 py-3 font-sans text-base font-bold tracking-normal text-primary">{section.title}</h3>
      <div className="space-y-3 px-4 leading-relaxed">
        {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {section.listIntro ? <p>{section.listIntro}</p> : null}
        {section.items ? (
          <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
        {section.closing ? <p>{section.closing}</p> : null}
      </div>
    </section>
  ));
}
