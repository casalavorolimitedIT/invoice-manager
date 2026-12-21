"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isSigned, SignaturePad } from "@/components/spa-forms/signature";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SpaFormSignature } from "@/lib/spa-forms/types";
import { appToast } from "@/lib/toast";

export function SigningPanel({
  submissionId,
  signer,
  nameLabel,
  buttonLabel,
}: {
  submissionId: string;
  signer: "client" | "aesthetician";
  nameLabel: string;
  buttonLabel: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<SpaFormSignature | null>(null);
  const [errors, setErrors] = useState<{ name?: string; signature?: string }>({});
  const [saving, setSaving] = useState(false);

  async function sign() {
    const found = {
      name: name.trim().length < 2 ? "Enter a full name." : undefined,
      signature: isSigned(signature) ? undefined : "Add a signature.",
    };
    setErrors(found);
    if (found.name || found.signature) return;

    setSaving(true);
    try {
      const response = await fetch(`/dashboard/spa-forms/${submissionId}/api`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signer, name, signature }),
      });
      const result = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        appToast.error("Signature not saved", { description: result?.error ?? "Try again." });
        return;
      }
      appToast.success("Signature saved");
      router.refresh();
    } catch {
      appToast.error("Signature not saved", { description: "Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor={`${signer}-name`} className="font-semibold">
          {nameLabel}
        </Label>
        <Input
          id={`${signer}-name`}
          value={name}
          maxLength={120}
          autoComplete="off"
          aria-invalid={errors.name ? true : undefined}
          onChange={(event) => setName(event.target.value)}
        />
        {errors.name ? <p className="text-sm font-medium text-destructive">{errors.name}</p> : null}
      </div>
      <SignaturePad id={`${signer}-signature`} value={signature} onChange={setSignature} error={errors.signature} />
      <Button className="h-11 px-6" disabled={saving} onClick={sign}>
        {saving ? "Saving…" : buttonLabel}
      </Button>
    </div>
  );
}
