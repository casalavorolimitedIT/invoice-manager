"use client";

import { useRef, useState } from "react";
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";

export function CopyReference({ reference }: { reference: string }) {
  const code = useRef<HTMLParagraphElement>(null);
  const [result, setResult] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(reference);
      setResult("copied");
    } catch {
      // Clipboard access can be blocked, so leave the code selected for a manual copy.
      if (code.current) window.getSelection()?.selectAllChildren(code.current);
      setResult("failed");
    }
  }

  return (
    <>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p ref={code} className="text-3xl font-bold tracking-wide text-primary tabular-nums select-all">
          {reference}
        </p>
        <Button type="button" variant="outline" className="h-12 min-w-36 gap-2 bg-background px-5 text-base" onClick={copy}>
          <HugeiconsIcon icon={result === "copied" ? Tick02Icon : Copy01Icon} strokeWidth={2} className="size-5" aria-hidden />
          {result === "copied" ? "Copied" : "Copy code"}
        </Button>
      </div>
      <p role="status" className={result === "failed" ? "mt-2 text-sm font-medium" : "sr-only"}>
        {result === "copied" ? "Reference copied" : result === "failed" ? "Couldn't copy it for you. The code is selected, so you can copy it yourself." : ""}
      </p>
    </>
  );
}
