import { ArrowRight01Icon, DatabaseIcon, SmartPhone01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataUseButton } from "@/components/spa-forms/data-use";
import { TreatmentMoon } from "@/components/spa-forms/treatment-moon";
import { SPA_FORMS, SPA_NAME } from "@/lib/spa-forms/definitions";
import { getPublicSpa } from "@/lib/supabase/spa-forms";
import { cn } from "@/lib/utils";

// Lets Safari's toolbar on the spa's tablet blend into the page.
export const viewport: Viewport = { themeColor: "#2b200a" };

// Short version of components/spa-forms/data-use.tsx, which must stay in step.
const dataStops = [
  { icon: SmartPhone01Icon, text: "Stays on this device until you press send" },
  { icon: DatabaseIcon, text: `Saved in ${SPA_NAME}'s private records` },
  { icon: UserGroupIcon, text: "Opened only by the spa's owners and editing staff" },
];

export default async function SpaFormsIndexPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getPublicSpa(slug))) notFound();

  return (
    <div className="bg-[#2b200a] text-[#f6f0e4]">
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-6 px-5 py-6 sm:px-10 lg:gap-5">
        <header className="space-y-6 sm:space-y-5 lg:space-y-4">
          <Image src="/selene-logo-light.png" alt={SPA_NAME} width={660} height={190} priority className="-ml-2 h-10 w-auto" />
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
            <h1 className="text-4xl leading-tight sm:text-6xl lg:shrink-0 lg:text-[3.5rem]">Which form do you need?</h1>
            <p className="mt-2 leading-relaxed text-[#d8cbb2] sm:text-lg lg:max-w-xs lg:pb-1 lg:text-base">
              Not sure? Start with the facial consultation, or ask your aesthetician.
            </p>
          </div>
        </header>

        <main className="flex flex-1 flex-col">
          <ul className="grid flex-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:max-h-[34rem] lg:grid-cols-4 lg:gap-4">
            {/* Moon sizes follow the screen height so a tablet shows every form without scrolling. */}
            {SPA_FORMS.map((form) => (
              <li key={form.type}>
                <Link
                  href={`/spa-forms/${slug}/${form.type}`}
                  className={cn(
                    "group flex h-full items-center gap-4 rounded-2xl border p-4 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-[#eee3cd] sm:flex-col sm:items-stretch sm:gap-0 sm:p-5",
                    form.signAfterConsultation
                      ? "border-[#6d5527] bg-[#3d2e10] hover:bg-[#4a3814] active:bg-[#5c4416]"
                      : "border-[#a98747] bg-[#6a5020] hover:bg-[#775b26] active:bg-[#85672d]",
                  )}
                >
                  <span className="flex shrink-0 items-center justify-center sm:min-h-0 sm:flex-1 sm:pb-4">
                    <TreatmentMoon
                      type={form.type}
                      className="size-16 transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 sm:size-[min(12rem,11dvh)] lg:size-[clamp(5rem,100dvh-37rem,13rem)]"
                    />
                  </span>
                  <span className="min-w-0 flex-1 sm:flex-none">
                    <span className="block text-lg leading-snug font-bold sm:text-2xl lg:text-xl">{form.shortTitle}</span>
                    <span className="mt-1 block text-sm leading-snug text-[#e3d8c2] sm:min-h-[2.75em] sm:text-base sm:leading-snug lg:min-h-[4.125em]">
                      {form.summary}
                    </span>
                  </span>
                  <span className="flex size-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#f6f0e4] font-bold text-[#3d2e10] transition-colors group-hover:bg-white sm:mt-3 sm:h-12 sm:w-full">
                    <span className="hidden sm:inline">Start form</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2.25} className="size-5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </main>

        <footer>
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <h2 className="font-sans text-base font-bold tracking-normal">Where your answers go</h2>
            <DataUseButton
              spaName={SPA_NAME}
              label="Read the full details"
              className="min-h-11 rounded-md font-bold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-[#eee3cd]"
            />
          </div>
          <ol className="mt-1 grid gap-3 sm:grid-cols-3 sm:gap-6">
            {dataStops.map((stop) => (
              <li key={stop.text} className="flex items-center gap-3 text-sm leading-snug text-[#e3d8c2]">
                <HugeiconsIcon icon={stop.icon} strokeWidth={1.75} className="size-6 shrink-0 text-[#c9ae78]" aria-hidden />
                {stop.text}
              </li>
            ))}
          </ol>
        </footer>
      </div>
    </div>
  );
}
