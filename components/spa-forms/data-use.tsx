"use client";

import { useRef } from "react";
import { Cancel01Icon, DatabaseIcon, SmartPhone01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";

/**
 * What clients are told about their answers. These are statements of fact:
 * update them if the database moves region, the access rules in
 * 021_spa_form_submissions.sql change, or answers start being sent elsewhere.
 */
function dataRoute(spaName: string) {
  return [
    {
      icon: SmartPhone01Icon,
      title: "This device",
      text: "Your answers stay on this page while you fill it in. Nothing is saved or sent until you press send at the end.",
    },
    {
      icon: DatabaseIcon,
      title: `${spaName}'s client records`,
      text: "They travel over an encrypted connection to the spa's private database, hosted by Supabase in Frankfurt, Germany.",
    },
    {
      icon: UserGroupIcon,
      title: "Your spa team",
      text: "Only the spa's owners and the staff they give editing access can open your form. People with view-only accounts can't.",
    },
  ];
}

export function DataRoute({ spaName }: { spaName: string }) {
  const stops = dataRoute(spaName);
  return (
    <ol>
      {stops.map((stop, index) => (
        <li key={stop.title} className="relative flex gap-4 pb-6 last:pb-0">
          {index < stops.length - 1 ? (
            <span aria-hidden className="absolute top-10 bottom-0 left-5 w-px -translate-x-1/2 bg-primary/40" />
          ) : null}
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
            <HugeiconsIcon icon={stop.icon} strokeWidth={1.75} className="size-5" aria-hidden />
          </span>
          <div className="space-y-1 pt-1.5">
            <p className="font-bold">{stop.title}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{stop.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DataUse({ spaName }: { spaName: string }) {
  return (
    <div className="space-y-6">
      <DataRoute spaName={spaName} />
      <dl className="space-y-4 border-t pt-6 text-sm leading-relaxed">
        <div>
          <dt className="font-bold">What the spa uses it for</dt>
          <dd className="text-muted-foreground">
            Checking a treatment is safe for you, planning it, contacting you, and keeping a record of what you agreed to.
          </dd>
        </div>
        <div>
          <dt className="font-bold">Where it doesn&apos;t go</dt>
          <dd className="text-muted-foreground">This form doesn&apos;t send your answers anywhere else.</dd>
        </div>
        <div>
          <dt className="font-bold">If you change your mind</dt>
          <dd className="text-muted-foreground">
            Ask the spa team to show you, correct, or delete your form. Give them the reference you get after sending.
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function DataUseButton({
  spaName,
  label = "Where your answers go",
  className,
}: {
  spaName: string;
  label?: string;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={
          className ??
          "min-h-11 rounded-md text-sm font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        }
      >
        {label}
      </button>
      {/* A native dialog stays inside this page's colour scope, unlike a portal. */}
      <dialog
        ref={dialog}
        aria-labelledby="data-use-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto mb-0 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-background p-0 text-left text-foreground backdrop:bg-black/40 sm:mb-auto sm:rounded-2xl"
      >
        <div className="p-6">
          <div className="mb-6 flex items-start justify-between gap-4">
            <h2 id="data-use-title" className="text-2xl text-primary">
              Where your answers go
            </h2>
            <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={() => dialog.current?.close()}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </Button>
          </div>
          <DataUse spaName={spaName} />
        </div>
      </dialog>
    </>
  );
}
