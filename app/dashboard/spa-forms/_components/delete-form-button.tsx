"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DeleteModal } from "@/components/custom/DeleteModal";
import { Button } from "@/components/ui/button";
import { appToast } from "@/lib/toast";

export function DeleteFormButton({ submissionId, clientName }: { submissionId: string; clientName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function remove() {
    const response = await fetch(`/dashboard/spa-forms/${submissionId}/api`, { method: "DELETE" }).catch(() => null);
    if (!response?.ok) {
      appToast.error("Form not deleted", { description: "Try again." });
      return;
    }
    appToast.success("Form deleted");
    router.push("/dashboard/spa-forms");
    router.refresh();
  }

  return (
    <>
      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setOpen(true)}>
        Delete form
      </Button>
      <DeleteModal
        open={open}
        onOpenChange={setOpen}
        onConfirm={remove}
        title="Delete form"
        confirmText="Delete form"
        description={`This permanently deletes ${clientName}'s answers, signatures and treatment notes. It can't be undone.`}
      />
    </>
  );
}
