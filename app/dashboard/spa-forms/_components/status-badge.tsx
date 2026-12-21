import { Badge } from "@/components/ui/badge";
import type { SpaFormStatus } from "@/lib/spa-forms/types";

export const SPA_FORM_STATUS_LABELS: Record<SpaFormStatus, string> = {
  "needs-client-signature": "Client to sign",
  "needs-aesthetician": "Aesthetician to sign",
  complete: "Complete",
};

const styles: Record<SpaFormStatus, string> = {
  "needs-client-signature": "border-amber-300 bg-amber-50 text-amber-900",
  "needs-aesthetician": "border-sky-300 bg-sky-50 text-sky-900",
  complete: "border-emerald-300 bg-emerald-50 text-emerald-900",
};

export function StatusBadge({ status }: { status: SpaFormStatus }) {
  return (
    <Badge variant="outline" className={styles[status]}>
      {SPA_FORM_STATUS_LABELS[status]}
    </Badge>
  );
}
