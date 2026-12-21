import Image from "next/image";
import { DataUseButton } from "@/components/spa-forms/data-use";

export function SpaFormPage({
  slug,
  spaName,
  children,
}: {
  slug: string;
  spaName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-5">
      <header className="flex items-center justify-between gap-4 py-5">
        {/* A full page load, so leaving a half-finished form triggers the browser's warning. */}
        <a href={`/spa-forms/${slug}`} className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Image src="/selene-logo.png" alt={`${spaName}, all forms`} width={660} height={190} priority className="h-10 w-auto" />
        </a>
        <DataUseButton spaName={spaName} />
      </header>
      <main className="pt-6 pb-16 sm:pt-10">{children}</main>
    </div>
  );
}
